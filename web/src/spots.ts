import {
  Coffee,
  Headphones,
  Laptop,
  Moon,
  Sofa,
  Sun,
  Utensils,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { SpotId } from "./play";
import type { WorldId } from "./worlds";

/** A seat names an animation from the library, so Studio can play it as well. */
export type Activity = { label: string; icon: LucideIcon; clip: string };

/** What each world does with its desk and its couch. */
export const spots: Record<WorldId, Record<SpotId, Activity>> = {
  office: {
    desk: { label: "Work", icon: Laptop, clip: "working" },
    couch: { label: "Sleep", icon: Moon, clip: "sleeping" },
  },
  field: {
    desk: { label: "Picnic", icon: Utensils, clip: "eating" },
    couch: { label: "Nap", icon: Sun, clip: "sleeping" },
  },
  ikea: {
    desk: { label: "Assemble", icon: Wrench, clip: "assembling" },
    couch: { label: "Test Sofa", icon: Sofa, clip: "sleeping" },
  },
  cafe: {
    desk: { label: "Sip Coffee", icon: Coffee, clip: "sipping" },
    couch: { label: "Chill", icon: Moon, clip: "sleeping" },
  },
  rooftop: {
    desk: { label: "Beats", icon: Headphones, clip: "beats" },
    couch: { label: "Lounge", icon: Moon, clip: "sleeping" },
  },
};

/** The activity of whoever has settled in, if anyone. */
export const activityAt = (
  world: WorldId,
  seat: SpotId | null,
): Activity | null => (seat ? spots[world][seat] : null);
