import React, { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { hasPermission } from '@/lib/permissions';
import { useComputerScan } from '@/hooks/useComputerScan';
import { filterSpecs, sortSpecs } from './computerSpecsUtils';
import ScanStatusBanner from './ScanStatusBanner';
import SpecsHeader from './SpecsHeader';
import ComputerSpecsTable from './ComputerSpecsTable';
import SpecDetailsModal from './SpecDetailsModal';
import RemoteScanModal from './RemoteScanModal';
import ScanResultsModal from './ScanResultsModal';
import ScanToast from './ScanToast';
import RoutedSubnetSettingsModal from './RoutedSubnetSettingsModal';
import AssignEmployeeModal from './AssignEmployeeModal';

// Page container for the Computer Specs dashboard. Owns page-level data fetching
// and cross-cutting UI state, composes the feature's focused components, and
// delegates scan orchestration to useComputerScan.
export default function ComputerSpecsView({ currentUser }) {
    const isITAdmin = !currentUser?.role || currentUser.role === 'IT Administrator';
    const canEdit = hasPermission(currentUser, 'specs', 'edit');

    // Page data
    const [specs, setSpecs] = useState([]);
    const [departmentsList, setDepartmentsList] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    // Table filters / sorting
    const [search, setSearch] = useState('');
    const [deptFilter, setDeptFilter] = useState('All');
    const [sortBy, setSortBy] = useState('updated_at');
    const [sortOrder, setSortOrder] = useState('desc');
    const [userSorted, setUserSorted] = useState(false);

    // Spec detail modal
    const [selectedSpec, setSelectedSpec] = useState(null);
    const [showSpecModal, setShowSpecModal] = useState(false);

    // Employee assignment modal
    const [assignTarget, setAssignTarget] = useState(null);

    // Subnet settings modal
    const [isRoutedSubnetsModalOpen, setIsRoutedSubnetsModalOpen] = useState(false);

    const fetchSpecs = useCallback(async () => {
        setIsLoading(true);
        try {
            const response = await api.get('/api/computer-specs');
            setSpecs(response.data);
        } catch (error) {
            console.error('Error fetching computer specs:', error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Silent version — updates table data without triggering the loading spinner
    const silentFetchSpecs = useCallback(async () => {
        try {
            const response = await api.get('/api/computer-specs');
            setSpecs(response.data);
        } catch (error) {
            console.error('Error fetching computer specs:', error);
        }
    }, []);

    const fetchDepartments = useCallback(async () => {
        try {
            const response = await api.get('/api/departments');
            setDepartmentsList(response.data);
        } catch (e) {
            console.error(e);
        }
    }, []);

    // Full / subnet / single-IP scan orchestration + Horizon queue polling.
    const scan = useComputerScan({ fetchSpecs, silentFetchSpecs });

    useEffect(() => {
        const initialize = async () => {
            fetchDepartments();
            await fetchSpecs();

            // Restore scanning state and live polling if the backend has jobs pending
            // (e.g. a scan was running when the page was last closed).
            await scan.resumeScanIfPending();
        };
        initialize();
    }, [fetchSpecs, fetchDepartments, scan.resumeScanIfPending]);

    const handleSort = (field) => {
        setUserSorted(true);
        if (sortBy === field) setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
        else { setSortBy(field); setSortOrder('asc'); }
    };

    const handleViewSpec = (spec) => {
        fetchDepartments();
        setSelectedSpec(spec);
        setShowSpecModal(true);
    };

    const handleCloseSpec = () => {
        setSelectedSpec(null);
        setShowSpecModal(false);
    };

    const handleClearAll = async () => {
        if (!window.confirm('Are you sure you want to clear all computer specifications from the dashboard list?')) {
            return;
        }

        try {
            await api.delete('/api/computer-specs');
            setSpecs([]);
            scan.resetScanState();
        } catch (error) {
            console.error('Error clearing computer specs:', error);
            alert('Failed to clear list: ' + (error?.response?.data?.message || error.message));
        }
    };

    const filteredSpecs = filterSpecs(specs, { search, deptFilter });
    const sortedSpecs = sortSpecs(filteredSpecs, { userSorted, sortBy, sortOrder });

    return (
        <>
            <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full font-sans">
                <ScanStatusBanner isScanningSubnet={scan.isScanningSubnet} subnetScanStatus={scan.subnetScanStatus} />

                <SpecsHeader
                    canEdit={canEdit}
                    isITAdmin={isITAdmin}
                    specsCount={specs.length}
                    onOpenSubnetsModal={() => setIsRoutedSubnetsModalOpen(true)}
                    onScanIndividualIp={scan.handleComputerSpecs}
                    onClearAll={handleClearAll}
                />

                <ComputerSpecsTable
                    specs={sortedSpecs}
                    total={specs.length}
                    isLoading={isLoading}
                    sortBy={sortBy}
                    sortOrder={sortOrder}
                    isPolling={scan.isPolling}
                    onSort={handleSort}
                    onViewSpec={handleViewSpec}
                    arpEntries={scan.arpEntries}
                    scanScope={scan.scanScope}
                    search={search}
                    onSearchChange={setSearch}
                    deptFilter={deptFilter}
                    onDeptFilterChange={setDeptFilter}
                    departmentsList={departmentsList}
                    canEdit={canEdit}
                    onAssignEmployee={setAssignTarget}
                />

                <AssignEmployeeModal
                    isOpen={Boolean(assignTarget)}
                    computer={assignTarget}
                    computers={specs}
                    onClose={() => setAssignTarget(null)}
                    onSaved={fetchSpecs}
                />

                <SpecDetailsModal
                    spec={selectedSpec}
                    isOpen={showSpecModal}
                    onClose={handleCloseSpec}
                />

                <RemoteScanModal
                    isOpen={scan.showRemoteForm}
                    onClose={scan.closeRemoteForm}
                    remoteForm={scan.remoteForm}
                    onRemoteFormChange={scan.setRemoteForm}
                    remoteScanError={scan.remoteScanError}
                    isRemoteScanning={scan.isRemoteScanning}
                    onSubmit={scan.handleRemoteScanSubmit}
                />

                <ScanResultsModal
                    isOpen={scan.isScanModalOpen}
                    onClose={scan.closeScanResults}
                    scanType={scan.scanType}
                    scanSource={scan.scanSource}
                    isScanLoading={scan.isScanLoading}
                    fullScanError={scan.fullScanError}
                    scanError={scan.scanError}
                    scanOutput={scan.scanOutput}
                    scanRanAt={scan.scanRanAt}
                    onRunAgain={scan.scanType === 'arp' ? scan.handleArp : scan.handleComputerSpecs}
                />

                <RoutedSubnetSettingsModal
                    isOpen={isRoutedSubnetsModalOpen}
                    onClose={() => setIsRoutedSubnetsModalOpen(false)}
                    onFullScan={scan.handleArp}
                    fullScanActive={scan.isFullScanActive}
                    onScanStart={scan.handleSubnetScanStart}
                    onScanStatusChange={scan.handleSubnetScanStatusChange}
                    onScanComplete={scan.handleSubnetScanComplete}
                />
            </div>

            <ScanToast scanToast={scan.scanToast} scanError={scan.fullScanError} />
        </>
    );
}
