import type { CmsGlobals, NavLink } from "./types";

export type MenuPlace = {
  place: "none" | "header" | "footer";
  column?: string;
  position?: "first" | "last";
};

function insertLink(links: NavLink[], link: NavLink, position: "first" | "last"): NavLink[] {
  const without = links.filter((item) => item.href !== link.href);
  return position === "first" ? [link, ...without] : [...without, link];
}

export function placePageInMenu(globals: CmsGlobals, link: NavLink, menu: MenuPlace): CmsGlobals {
  if (menu.place === "none") return globals;
  const position = menu.position === "first" ? "first" : "last";
  if (menu.place === "header") {
    return {
      ...globals,
      header: {
        ...globals.header,
        links: insertLink(globals.header.links, link, position),
      },
    };
  }
  const columnTitle = menu.column?.trim();
  if (!columnTitle) return globals;
  const columns = globals.footer.columns.map((column) =>
    column.title === columnTitle
      ? { ...column, links: insertLink(column.links, link, position) }
      : column,
  );
  if (!columns.some((column) => column.title === columnTitle)) {
    columns.push({ title: columnTitle, links: [link] });
  }
  return {
    ...globals,
    footer: { ...globals.footer, columns },
  };
}
