import type { ReactElement } from "react";
import type { BubbleMessage } from "./index.js";

export function Bubble(
  props: BubbleMessage & {
    dark?: boolean;
    maxWidth?: number;
    scale?: number;
  },
): ReactElement;
