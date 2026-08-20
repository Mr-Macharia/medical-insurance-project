"""Non-blocking, connection-safe DuckDB toolkit.

Agno executes sync tool entrypoints inline on the event loop (see
`agno/tools/function.py`, which calls `self.function.entrypoint(**args)`
directly with no `to_thread` offload). Since the agent serves AG-UI over a
single uvicorn process, one user's SQL blocked *every* other in-flight request
— including CopilotKit's thread-name-generation calls, which then tripped
undici's 300s `headersTimeout` as `UND_ERR_HEADERS_TIMEOUT`.

Two changes fix that:
  1. Every tool entrypoint is `async` and hands the blocking work to a worker
     thread, so the event loop keeps serving other users mid-query.
  2. Each query runs on its own `connection.cursor()`. The agent shares one
     DuckDB connection (config.get_db), and a single connection is not safe for
     concurrent use; cursors are the documented way to fan out. The parquet
     view is inherited by each cursor, so there is nothing to re-create.
"""

import asyncio

import duckdb
from agno.tools.duckdb import DuckDbTools
from agno.utils.log import log_debug, log_info


class ConcurrentDuckDbTools(DuckDbTools):
    """DuckDbTools whose query paths are async and cursor-isolated."""

    def _run_query_sync(self, query: str) -> str:
        """Blocking query body — always called in a worker thread."""
        # Remove backticks; if multiple statements were passed, run only the first.
        formatted_sql = query.replace("`", "").split(";")[0]

        try:
            log_info(f"Running: {formatted_sql}")
            # Per-call cursor: isolates this query from concurrent runs sharing
            # the same underlying connection.
            cursor = self.connection.cursor()
            try:
                query_result = cursor.sql(formatted_sql)
                result_output = "No output"
                if query_result is not None:
                    try:
                        rows = query_result.fetchall()
                        result_rows = [
                            str(row[0]) if len(row) == 1 else ",".join(str(x) for x in row)
                            for row in rows
                        ]
                        result_output = (
                            ",".join(query_result.columns) + "\n" + "\n".join(result_rows)
                        )
                    except AttributeError:
                        result_output = str(query_result)
                log_debug(f"Query result: {result_output}")
                return result_output
            finally:
                cursor.close()
        except duckdb.Error as e:
            return str(e)
        except Exception as e:
            return str(e)

    async def run_query(self, query: str) -> str:
        """Function that runs a query and returns the result.

        :param query: SQL query to run
        :return: Result of the query
        """
        return await asyncio.to_thread(self._run_query_sync, query)

    async def show_tables(self, show_tables: bool) -> str:
        """Function to show tables in the database

        :param show_tables: Show tables in the database
        :return: List of tables in the database
        """
        if not show_tables:
            return "No tables to show"
        return await self.run_query("SHOW TABLES;")

    async def describe_table(self, table: str) -> str:
        """Function to describe a table

        :param table: Table to describe
        :return: Description of the table
        """
        description = await self.run_query(f"DESCRIBE {table};")
        return f"{table}\n{description}"

    async def inspect_query(self, query: str) -> str:
        """Function to inspect a query and return the query plan. Always inspect your query before running them.

        :param query: Query to inspect
        :return: Query plan
        """
        return await self.run_query(f"explain {query};")

    async def summarize_table(self, table: str) -> str:
        """Function to compute a number of aggregates over a table.
        The function launches a query that computes a number of aggregates over all columns,
        including min, max, avg, std and approx_unique.

        :param table: Table to summarize
        :return: Summary of the table
        """
        return await self.run_query(f"SUMMARIZE {table};")
