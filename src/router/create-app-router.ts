import type { ComponentType } from "react";
import { createBrowserRouter, type RouteObject } from "react-router";
import routesFile from "../routes.json";
import { PAGE_LOADERS } from "./pages";
import type { RouteNode, RoutesFile } from "./types";

const file = routesFile as RoutesFile;

function materialize(node: RouteNode): RouteObject {
  const loader = PAGE_LOADERS[node.page];
  if (!loader) {
    throw new Error(`No page module for ${node.page}`);
  }
  const lazy = async () => {
    const mod = (await loader()) as { default: ComponentType };
    return { Component: mod.default };
  };
  if (node.index) {
    return { id: node.id, index: true as const, lazy };
  }
  return {
    id: node.id,
    path: node.path,
    lazy,
    children: node.children?.map(materialize),
  };
}

export function createAppRouter() {
  return createBrowserRouter(file.routes.map(materialize), {
    basename: file.basename,
  });
}
