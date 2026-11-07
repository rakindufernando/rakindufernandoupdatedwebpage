import archive from "./photography.json";

export type Photo = (typeof archive.photos)[number];
// Publication provenance is stored alongside each original record. The legacy
// `date` remains intact, but is never used as an unverified sorting fallback.
export const publicationDate = (photo: Photo): string | null => photo.publication?.status === "verified" ? photo.publication.date : null;
const publicationTime = (photo: Photo) => publicationDate(photo) ? photo.publication.timestamp : null;
export const newestFirst = (items: readonly Photo[]): Photo[] => [...items].sort((a, b) => {
  const first = publicationTime(a), second = publicationTime(b);
  if (first && second) return second.localeCompare(first) || a.id.localeCompare(b.id);
  if (first) return -1;
  if (second) return 1;
  return a.id.localeCompare(b.id);
});
export const photos: readonly Photo[] = newestFirst(archive.photos);
export const collections = [
  { id: "celebrations", number: "01", name: "Celebrations", note: "Birthdays, milestones & the people who make them.", cover: "raki-photo-01" },
  { id: "together", number: "02", name: "Together", note: "Weddings, family & moments shared.", cover: "raki-photo-25" },
  { id: "journeys", number: "03", name: "Journeys", note: "Days out, new places & a change of scene.", cover: "raki-photo-02" },
  { id: "community", number: "04", name: "Community", note: "Faith, culture & the stories that connect us.", cover: "raki-photo-10" },
] as const;
export const getPhoto = (id: string) => photos.find(photo => photo.id === id)!;
export const photoYear = (photo: Photo) => publicationDate(photo)?.slice(0, 4) ?? "Undated";
const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
export const photoDate = (photo: Photo) => publicationDate(photo) ? dateFormat.format(new Date(`${publicationDate(photo)}T12:00:00Z`)) : "Publication date unverified";
const normalizeSearch = (value: string) => value.normalize("NFKC").toLocaleLowerCase().replace(/[’‘']/g, "").replace(/\s+/g, " ").trim();
export const filterPhotos = (items: readonly Photo[], query: string, collection: string) => {
  const terms = normalizeSearch(query).split(" ").filter(Boolean);
  return newestFirst(items).filter(photo => {
    if (collection !== "all" && photo.collection !== collection) return false;
    const category = collections.find(item => item.id === photo.collection);
    const details = normalizeSearch(`${photo.title} ${photo.caption} ${photo.collection} ${category?.name ?? ""} ${category?.note ?? ""} ${photo.date} ${publicationDate(photo) ?? ""} ${photoDate(photo)}`);
    return terms.every(term => details.includes(term));
  });
};
