/**
 * Copyright IBM Corp. 2025, 2026
 *
 * This source code is licensed under the Apache-2.0 license found in the
 * LICENSE file in the root directory of this source tree.
 */

/**
 * TASK-FE-004 — Scaffold the Contract Queue UI and render initial contract row on upload success
 * TASK-FE-005 — Implement queue polling loop and live status rendering
 */

import { useEffect, useRef } from 'react';
import {
  DataTable,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  Tag,
} from '@carbon/react';

/**
 * Polling interval in milliseconds (~2 s satisfies NFR-2 3-second threshold).
 * AR-5: confirm with Engineering before finalising.
 */
const POLL_INTERVAL_MS = 2000;

/** Terminal states — polling stops when every visible contract is in one of these. */
const TERMINAL_STATUSES = new Set(['Complete', 'Failed']);

const HEADERS = [
  { key: 'filename', header: 'Filename' },
  { key: 'upload_timestamp', header: 'Uploaded' },
  { key: 'status', header: 'Status' },
];

const STATUS_TAG_TYPE = {
  Pending: 'gray',
  Processing: 'blue',
  Complete: 'green',
  Failed: 'red',
};

function formatTimestamp(iso) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

/**
 * ContractQueueUI — displays the live contract queue.
 *
 * @param {{ contracts: object[], onContractsUpdate: (contracts: object[]) => void }} props
 *   contracts        — current list of contract records (controlled by parent)
 *   onContractsUpdate — callback to replace the list when poll returns new data
 */
const ContractQueueUI = ({ contracts, onContractsUpdate }) => {
  // Track whether the component is mounted to prevent state updates after unmount.
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // -------------------------------------------------------------------------
  // TASK-FE-005 — Polling loop
  // -------------------------------------------------------------------------

  // Derive a stable string key from the current statuses so the effect
  // re-evaluates when statuses change without putting the full array in deps.
  const statusKey = contracts.map((c) => c.status).join(',');

  useEffect(() => {
    // Do not start a poll when every contract is already terminal.
    const allTerminal =
      contracts.length > 0 &&
      contracts.every((c) => TERMINAL_STATUSES.has(c.status));
    if (allTerminal) return;

    async function poll() {
      try {
        const res = await fetch('/contracts');
        if (!mountedRef.current) return;
        if (!res.ok) return; // Silent retry on non-2xx (TASK-FE-005 spec)
        const data = await res.json();
        if (mountedRef.current) {
          onContractsUpdate(data);
        }
      } catch {
        // Silent retry — do not stop the interval or show an error (TASK-FE-005 spec)
      }
    }

    const intervalId = setInterval(poll, POLL_INTERVAL_MS);

    return () => {
      clearInterval(intervalId);
    };
    // contracts is intentionally not listed — we use contracts.length and statusKey
    // to re-evaluate the stop-condition without capturing the full array reference.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contracts.length, statusKey, onContractsUpdate]);

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  const rows = contracts.map((c) => ({
    id: c.id,
    filename: c.filename,
    upload_timestamp: c.upload_timestamp,
    status: c.status,
  }));

  return (
    <DataTable rows={rows} headers={HEADERS}>
      {({
        rows: tableRows,
        headers,
        getHeaderProps,
        getRowProps,
        getTableProps,
        getTableContainerProps,
      }) => (
        <TableContainer
          title="Contract queue"
          description="All uploaded contracts and their current processing status"
          {...getTableContainerProps()}
        >
          <Table {...getTableProps()} aria-label="Contract queue table">
            <TableHead>
              <TableRow>
                {headers.map((header) => (
                  <TableHeader key={header.key} {...getHeaderProps({ header })}>
                    {header.header}
                  </TableHeader>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {tableRows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={HEADERS.length}>
                    <p className="cs--contracts__empty-state">
                      No contracts uploaded yet.
                    </p>
                  </TableCell>
                </TableRow>
              )}
              {tableRows.map((row) => (
                <TableRow key={row.id} {...getRowProps({ row })}>
                  {row.cells.map((cell) => (
                    <TableCell key={cell.id}>
                      {cell.info.header === 'status' ? (
                        <Tag type={STATUS_TAG_TYPE[cell.value] ?? 'gray'}>
                          {cell.value}
                        </Tag>
                      ) : cell.info.header === 'upload_timestamp' ? (
                        formatTimestamp(cell.value)
                      ) : (
                        cell.value
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </DataTable>
  );
};

export default ContractQueueUI;
