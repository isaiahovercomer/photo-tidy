export function parseHistory(row: Record<string, any>): Record<string, unknown> {
  return { id: row.id, userId: row.user_id, folderName: row.folder_name, opType: row.op_type, summary: JSON.parse(row.summary_json), entries: JSON.parse(row.entries_json), itemCount: row.item_count, totalBytes: row.total_bytes, createdAt: row.created_at };
}
export const historyColumns = 'id, user_id, folder_name, op_type, summary_json, entries_json, item_count, total_bytes, created_at';
