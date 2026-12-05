import React from 'react';

export function Table({
  className = '',
  containerClassName = '',
  children,
  ...props
}: React.TableHTMLAttributes<HTMLTableElement> & {
  containerClassName?: string;
}) {
  return (
    <div
      className={`w-full max-w-full min-w-0 overflow-x-auto ${containerClassName}`}
      style={{
        borderRadius: 'var(--token-semantic-radii-control)',
        border: 'var(--token-semantic-borders-default) solid var(--token-semantic-colors-border-strong)',
      }}
    >
      <table className={`w-full caption-bottom text-sm ${className}`} {...props}>
        {children}
      </table>
    </div>
  );
}

export function TableHeader({
  className = '',
  children,
  ...props
}: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className={`border-b ${className}`}
      style={{
        borderColor: 'var(--token-semantic-colors-border-strong)',
        backgroundColor: 'var(--token-semantic-colors-surface-sunken)',
      }}
      {...props}
    >
      {children}
    </thead>
  );
}

export function TableRow({
  className = '',
  children,
  ...props
}: React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={`border-b transition-colors ${className}`}
      style={{ borderColor: 'var(--token-semantic-colors-border-subtle)' }}
      {...props}
    >
      {children}
    </tr>
  );
}

export function TableHead({
  className = '',
  children,
  ...props
}: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={`h-12 px-4 text-left align-middle font-semibold ${className}`}
      style={{ color: 'var(--token-semantic-colors-text-secondary)' }}
      {...props}
    >
      {children}
    </th>
  );
}

export function TableCell({
  className = '',
  children,
  ...props
}: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={`p-4 align-middle ${className}`}
      style={{ color: 'var(--token-semantic-colors-text-primary)' }}
      {...props}
    >
      {children}
    </td>
  );
}

export function TableBody({
  className = '',
  children,
  ...props
}: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody className={className} {...props}>
      {children}
    </tbody>
  );
}
