import { generatePath } from "react-router";
import type { ChainmailPresetId } from "@/playground/chainmail-presets";
import routesFile from "../routes.json";
import type { RouteNode, RoutesFile } from "./types";

const routes = routesFile as RoutesFile;

function joinPath(parent: string, segment?: string, index?: boolean): string {
  if (index) {
    return parent === "" ? "/" : parent;
  }
  if (!segment) {
    return parent === "" ? "/" : parent;
  }
  if (segment.startsWith("/")) {
    return segment;
  }
  if (parent === "/" || parent === "") {
    return `/${segment}`;
  }
  return `${parent}/${segment}`;
}

export function collectRoutePaths(
  nodes: RouteNode[] = routes.routes,
  parent = "",
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const node of nodes) {
    const path = joinPath(parent, node.path, node.index);
    map[node.id] = path;
    if (node.children) {
      Object.assign(map, collectRoutePaths(node.children, path));
    }
  }
  return map;
}

const pathById = collectRoutePaths();

export function href(
  id: string,
  params?: Record<string, string>,
): string {
  const pattern = pathById[id];
  if (!pattern) {
    throw new Error(`Unknown route id: ${id}`);
  }
  return params ? generatePath(pattern, params) : pattern;
}

export function playgroundHref(preset: ChainmailPresetId = "basic"): string {
  return `${href("playground")}?chainmail=${preset}`;
}

export function navItems(): { id: string; label: string; to: string }[] {
  const items: { id: string; label: string; to: string }[] = [];

  const walk = (nodes: RouteNode[]) => {
    for (const node of nodes) {
      if (node.nav) {
        items.push({
          id: node.id,
          label: node.nav,
          to: node.id === "playground" ? playgroundHref() : href(node.id),
        });
      }
      if (node.children) {
        walk(node.children);
      }
    }
  };

  walk(routes.routes);
  return items;
}

export function pageIds(nodes: RouteNode[] = routes.routes): string[] {
  const ids: string[] = [];
  for (const node of nodes) {
    ids.push(node.page);
    if (node.children) {
      ids.push(...pageIds(node.children));
    }
  }
  return ids;
}

export { routes };
