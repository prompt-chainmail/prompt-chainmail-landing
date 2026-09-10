import { Outlet } from "react-router";
import { PlaygroundEvaluatorProvider } from "@/playground/PlaygroundEvaluatorProvider";

export default function DocsLayout() {
  return (
    <PlaygroundEvaluatorProvider>
      <Outlet />
    </PlaygroundEvaluatorProvider>
  );
}
