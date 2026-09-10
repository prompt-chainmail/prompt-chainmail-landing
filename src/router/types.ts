export type RouteNode = {
  id: string;
  path?: string;
  index?: boolean;
  page: string;
  nav?: string;
  children?: RouteNode[];
};

export type RoutesFile = {
  basename: string;
  routes: RouteNode[];
};
