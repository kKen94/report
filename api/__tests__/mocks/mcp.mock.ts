/** The protocol revision the MCP server speaks, besides the 2025 ones. */
export const MODERN_REVISION = '2026-07-28';

/** What `check_service` answers while the database answers. */
export const SERVICE_UP = { status: 'ok', version: '4.5.6-spec', database: 'ok' };
