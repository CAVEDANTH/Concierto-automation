/**
 * ============================================================================
 * SANITY PIPELINE MAP — PDF test-case rows → BDD steps
 * ============================================================================
 *
 * Defines, per module, the exact stages from the manager's Excel/PDF
 * ("Online_Assess_Migrate_AWS") that the SANITY (happy-path) flow exercises.
 * Each stage maps to one or more Gherkin step substrings; PipelineReporter
 * marks a stage:
 *   - running  when the first of its `steps` substrings begins,
 *   - passed   when the LAST of its `steps` substrings ends without error,
 *   - failed   when any of its `steps` ends with an error.
 *
 * Stage ids/titles mirror the PDF's "Sl No" + "Test Case Title". Alternative,
 * negative, and bulk-import rows (e.g. "via Excel", "Cancel Discovery Launch",
 * "Add More Scopes") are intentionally excluded — this is sanity, not
 * regression. To cover a new module, add another entry below; no reporter
 * changes needed.
 *
 * `feature` must match the `Feature:` title (as it appears in the Playwright
 * test title path).
 */

export interface PipelineStage {
    /** PDF "Sl No" (e.g. "1", "3a") or a short tag for pre-checks. */
    id: string;
    /** PDF "Test Case Title" (display label on the pipeline node). */
    title: string;
    /** Gherkin step substrings (case-insensitive), in execution order. */
    steps: string[];
}

export interface PipelineModule {
    /** Stable slug for the module. */
    key: string;
    /** Display name shown on the dashboard card. */
    module: string;
    /** Must match the BDD `Feature:` title. */
    feature: string;
    stages: PipelineStage[];
}

export const PIPELINE_MODULES: PipelineModule[] = [
    {
        key: 'host-based-discovery',
        module: 'Migration Preparation & Host-Based Discovery',
        feature: 'Migrate SSP Host-Based Discovery', 
        stages: [
            { id: '0', title: 'Login', steps: ['welcome heading for the logged-in user'] },
            { id: '1', title: 'Create Migration Scope (IP Address)', steps: ['fill and save basic details for IP Address', 'basic details should be saved successfully'] },
            { id: '2', title: 'Add Source & Target Environment', steps: ['fill and save source and target environment from config', 'source and target environment should be saved successfully'] },
            { id: '3', title: 'Add Replication Server', steps: ['add replication server from config', 'replication server should be saved successfully'] },
            { id: '4', title: 'Replication Server Validation', steps: ['complete replication server validation from config', 'replication server validation should complete'] },
            { id: '5', title: 'Add Source Credentials', steps: ['add Windows and Linux credentials from config', 'credentials should be saved'] },
            { id: '6', title: 'Add Source VMs', steps: ['add source VMs from config', 'source VMs should be saved'] },
            { id: '7', title: 'Source VM Validation', steps: ['complete VM validation from config', 'VM validation should complete'] },
            { id: '8', title: 'Notify Team → Cloud Ignite', steps: ['complete notify team from config', 'notify team should complete and Cloud Ignite'] },
            { id: '9', title: 'Create Discovery', steps: ['create the host-based discovery from the IP scope', 'host-based discovery should be created'] },
            { id: '10', title: 'Activate Discovery', steps: ['activate the host-based discovery', 'host-based discovery should be activated'] },
            { id: '11', title: 'Launch & Monitor Discovery', steps: ['launch the host-based discovery with servers', 'wait for the host-based discovery to complete', 'host-based discovery should be completed successfully'] },
            { id: '12', title: 'Verify Discovery Logs', steps: ['verify the host-based discovery logs', 'logs should show no errors'] },
            { id: '13', title: 'View Component & Run Details', steps: ['view the component details for the host-based discovery', 'component details should be stored'] },
        ],
    },
    {
        key: 'file-based-discovery',
        module: 'Migration Preparation & File-Based Discovery',
        feature: 'Migrate SSP File-Based Discovery',
        stages: [
            { id: '0', title: 'Login', steps: ['welcome heading for the logged-in user'] },
            { id: '1', title: 'Create Migration Scope (File Inventory)', steps: ['fill and save file scope basic details from config', 'basic details should be saved successfully'] },
            { id: '2', title: 'Add Source & Target Environment', steps: ['fill and save file scope source and target environment from config', 'file scope source and target environment should be saved'] },
            { id: '3', title: 'Upload File + Transformation Mapping', steps: ['complete the file scope upload step from config', 'upload and transformation mapping should be completed'] },
            { id: '4', title: 'Notify Team → Cloud Ignite', steps: ['complete notify team from config', 'notify team should complete and Cloud Ignite'] },
            { id: '5', title: 'Create Discovery', steps: ['create the file-based discovery from the file scope', 'file-based discovery should be created'] },
            { id: '6', title: 'Activate Discovery', steps: ['activate the file-based discovery', 'file-based discovery should be activated'] },
            { id: '7', title: 'Launch & Monitor Discovery', steps: ['wait for the file-based discovery to complete', 'file-based discovery should be completed successfully'] },
            { id: '8', title: 'Verify Discovery Logs', steps: ['verify the file-based discovery logs', 'logs should show no errors'] },
            { id: '9', title: 'View Component & Run Details', steps: ['view the component details for the file-based discovery', 'component details should be stored for future use'] },
        ],
    },
    {
        // Full E2E: Host Discovery → File Discovery → Assessment → Mobilize → Migrate.
        // Stages mirror ONLY what Migrate_SSP_E2E_Migration.feature actually executes
        // (not the full PDF catalogue). Repeated step text across phases (e.g. notify
        // team, login) is resolved by PipelineReporter advancing to the next open stage.
        key: 'e2e-migration',
        module: 'End-to-End Migration (Host → File → Assessment → Mobilize → Migrate)',
        feature: 'Migrate SSP End-to-End Migration',
        stages: [
            { id: '0', title: 'Login', steps: ['welcome heading for the logged-in user'] },

            // ── Host-Based Discovery ──
            { id: '1', title: 'Create Migration Scope (IP Address)', steps: ['fill and save basic details for IP Address'] },
            { id: '2', title: 'Add Source & Target Environment', steps: ['fill and save source and target environment from config'] },
            { id: '3', title: 'Add Replication Server', steps: ['add replication server from config'] },
            { id: '4', title: 'Replication Server Validation', steps: ['complete replication server validation from config'] },
            { id: '5', title: 'Add Source Credentials', steps: ['add Windows and Linux credentials from config'] },
            { id: '6', title: 'Add Source VMs', steps: ['add source VMs from config'] },
            { id: '7', title: 'Source VM Validation', steps: ['complete VM validation from config'] },
            { id: '8', title: 'Notify Team → Cloud Ignite (Host)', steps: ['complete notify team from config'] },
            { id: '9', title: 'Create Discovery (Host)', steps: ['create the host-based discovery from the IP scope'] },
            { id: '10', title: 'Activate Discovery (Host)', steps: ['activate the host-based discovery'] },
            { id: '11', title: 'Launch & Monitor Discovery (Host)', steps: ['wait for the host-based discovery to complete', 'host-based discovery should be completed successfully'] },
            { id: '12', title: 'Verify Discovery Logs (Host)', steps: ['verify the host-based discovery logs'] },
            { id: '13', title: 'View Component Details (Host)', steps: ['view the component details for the host-based discovery'] },

            // ── File-Based Discovery ──
            { id: '14', title: 'Create Migration Scope (File Inventory)', steps: ['fill and save file scope basic details'] },
            { id: '15', title: 'Add Source & Target Environment (File)', steps: ['fill and save file scope source and target environment'] },
            { id: '16', title: 'Upload File + Transformation Mapping', steps: ['complete the file scope upload step from config'] },
            { id: '17', title: 'Notify Team → Cloud Ignite (File)', steps: ['complete notify team from config'] },
            { id: '18', title: 'Create Discovery (File)', steps: ['create the file-based discovery from the file scope'] },
            { id: '19', title: 'Activate Discovery (File)', steps: ['activate the file-based discovery'] },
            { id: '20', title: 'Launch & Monitor Discovery (File)', steps: ['wait for the file-based discovery to complete', 'file-based discovery should be completed successfully'] },
            { id: '21', title: 'Verify Discovery Logs (File)', steps: ['verify the file-based discovery logs'] },
            { id: '22', title: 'View Component Details (File)', steps: ['view the component details for the file-based discovery'] },

            // ── Assessment ──
            { id: '23', title: 'Create Assessment', steps: ['initialize a new assessment using the dynamically generated File scope name'] },
            { id: '24', title: 'Assessment Completed', steps: ['the assessment should reach'] },
            { id: '25', title: 'Review: Discovered Real Estate', steps: ['validate the Discovered Real Estate data'] },
            { id: '26', title: 'Review: Application Summary & Dependencies', steps: ['navigate through Application summary and Major Dependencies'] },
            { id: '27', title: 'Review: VM Summary & Consumption', steps: ['validate VM Summary and Consumption Based Analysis'] },
            { id: '28', title: 'Assessment Questionnaire', steps: ['upload the Assessment Questionnaire from config'] },
            { id: '29', title: 'Executive Questionnaire', steps: ['upload the Executive Questionnaire from config'] },
            { id: '30', title: 'Recommendation & Selections', steps: ['configure Recommendation and Selections based on config'] },
            { id: '31', title: 'Migration Decisions → Appendix', steps: ['navigate through Migration Decisions to Appendix'] },
            { id: '32', title: 'Generate PDF & Submit for Approval', steps: ['approve the assessment as CAB approver and submit email'] },
            { id: '33', title: 'CAB Approve Assessment', steps: ['approve the created assessment in the application assessment report', 'the assessment should show Approved status in the application assessment report'] },

            // ── Mobilize ──
            { id: '34', title: 'Create Migration Plan', steps: ['create a migration wave plan from config'] },
            { id: '35', title: 'Workload Landing Zone (Use Existing)', steps: ['configure the workload landing zone using existing from config'] },
            { id: '36', title: 'Move Group', steps: ['create the move group from config'] },
            { id: '37', title: 'CAB Approve Migration Plan', steps: ['approve the migration wave plan from My Approvals on the dashboard'] },

            // ── Migrate ──
            { id: '38', title: 'Execute Migration (VMs Active)', steps: ['open Execute Migration from Cloud Mach and verify all VMs are Active'] },
            { id: '39', title: 'Workflow Complete', steps: ['the SSP assessment workflow should be successfully completed'] },
        ],
    },
];
