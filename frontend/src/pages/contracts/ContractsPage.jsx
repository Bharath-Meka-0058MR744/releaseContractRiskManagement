/**
 * Copyright IBM Corp. 2025, 2026
 *
 * This source code is licensed under the Apache-2.0 license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { useState } from 'react';
import { Column, Grid } from '@carbon/react';
import { PageHeader } from '@carbon/ibm-products';
import { PageLayout } from '../../layouts/page-layout';
import { Footer } from '../../components/footer/Footer';
import UploadUI from './UploadUI';
import ContractQueueUI from './ContractQueueUI';

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------
const ContractsPage = () => {
  /**
   * Shared contract list state.
   * Initialised empty; populated by:
   *   1. UploadUI on upload success (optimistic insert of the Pending record)
   *   2. ContractQueueUI on each poll cycle (authoritative full-list replacement)
   */
  const [contracts, setContracts] = useState([]);

  /**
   * Called by UploadUI when POST /contracts returns 201.
   * Prepends the new Pending record immediately so the user sees it before the
   * first poll fires (satisfies NFR-4 visible-feedback requirement).
   */
  function handleUploadSuccess(newContract) {
    setContracts((prev) => {
      // Guard against duplicates if a poll fires at the same instant
      if (prev.some((c) => c.id === newContract.id)) return prev;
      return [newContract, ...prev];
    });
  }

  /**
   * Called by ContractQueueUI each time GET /contracts returns a fresh list.
   * Replaces the displayed list entirely; the poll is the authoritative source.
   */
  function handleContractsUpdate(freshList) {
    setContracts(freshList);
  }

  return (
    <PageLayout
      className="cs--contracts"
      fallback={<p>Loading contracts...</p>}
    >
      {/* ---------------------------------------------------------------- */}
      {/* Page header                                                       */}
      {/* ---------------------------------------------------------------- */}
      <PageHeader
        title="Contracts"
        subtitle="Upload and review contract risk assessments"
        className="cs--contracts__page-header"
      />

      {/* ---------------------------------------------------------------- */}
      {/* Upload section — TASK-FE-001/002/003                              */}
      {/* ---------------------------------------------------------------- */}
      <Grid className="cs--contracts__upload-grid">
        <Column sm={4} md={6} lg={8}>
          <h2 className="cs--contracts__section-heading">Upload a contract</h2>
          <p className="cs--contracts__section-body">
            Select a PDF or DOCX file (max 10 MB). The file will be assessed for
            risk after upload.
          </p>
          <UploadUI onUploadSuccess={handleUploadSuccess} />
        </Column>
      </Grid>

      {/* ---------------------------------------------------------------- */}
      {/* Contract queue — TASK-FE-004/005                                  */}
      {/* ---------------------------------------------------------------- */}
      <Grid className="cs--contracts__table-grid">
        <Column sm={4} md={8} lg={16}>
          <ContractQueueUI
            contracts={contracts}
            onContractsUpdate={handleContractsUpdate}
          />
        </Column>
      </Grid>

      <Footer />
    </PageLayout>
  );
};

export default ContractsPage;
