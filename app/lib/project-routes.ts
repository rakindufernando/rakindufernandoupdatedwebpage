// Detailed case studies extend the original project records without duplicating them.
export const techTrendPath = "/work/ui-ux-design/techtrend";
export const posSystemPath = "/work/software-development/pos-system";
const caseStudies: Record<string, string> = { "project-01": techTrendPath, "project-09": posSystemPath };
export const projectDetailPath = (id: string) => caseStudies[id];
