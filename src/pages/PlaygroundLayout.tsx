import { Outlet } from "react-router";
import { PlaygroundEvaluatorProvider } from "@/playground/PlaygroundEvaluatorProvider";

export default function PlaygroundLayout() {
  return (
    <PlaygroundEvaluatorProvider>
      <Outlet />
    </PlaygroundEvaluatorProvider>
  );
}
