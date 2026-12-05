// "28.11" — kun va oy
export const dayMonth = (iso: string | Date) => {
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export const cardTitle = "m-0 text-lg leading-tight font-bold tracking-tight";
