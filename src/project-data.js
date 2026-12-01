export * from './project-data-original.js';
import { mergeProjects as originalMergeProjects } from './project-data-original.js';
const SYSTEM_PROFILE_ID='portfolio-profile-config';
export function mergeProjects(...args){
  return originalMergeProjects(...args).filter(project=>project?.id!==SYSTEM_PROFILE_ID);
}

