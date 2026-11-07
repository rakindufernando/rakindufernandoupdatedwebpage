// Detailed case studies extend the original project records without duplicating them.
export const techTrendPath = "/work/ui-ux-design/techtrend";
export const posSystemPath = "/work/software-development/pos-system";
export const photographyPath = "/photography_rakistudios.html";
const caseStudies: Record<string, string> = { "project-01": techTrendPath, "project-09": posSystemPath, "project-26": photographyPath };
export const projectDetailPath = (id: string) => caseStudies[id];
