import Link from "next/link";
import type { ReactNode } from "react";

export function ContentTable({ columns, rows, kind, empty }: {
  columns: string[];
  rows: { id: string; cells: ReactNode[] }[];
  kind: "models" | "news" | "offers";
  empty: string;
}) {
  return (
    <div className="workspace-panel overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr>{[...columns, "Үйлдэл"].map((column) => (
            <th key={column} scope="col" className="text-left px-3 py-2 whitespace-nowrap">{column}</th>
          ))}</tr>
        </thead>
        <tbody>
          {rows.map(({ id, cells }) => (
            <tr key={id} className="border-t border-[#e7e7ea]">
              {cells.map((cell, index) => <td key={columns[index]} className="px-3 py-2">{cell}</td>)}
              <td className="px-3 py-2"><Link href={`/admin/${kind}/${id}`} className="workspace-button">Засах</Link></td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={columns.length + 1} className="px-3 py-7 text-center workspace-muted">{empty}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
