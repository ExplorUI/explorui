// Explicit, dependency-free public API. Importing this module never mounts or fetches.
export * from './interactive-core.mjs';
export {tableRows,rankChoices,functionValue,dashboardView,activeEdges} from './interactive-v2-core.mjs';
export {render} from './interactive-renderer.mjs';
