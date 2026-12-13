import type { ReactNode } from "react";
import { Hand, Maximize, Minus, MousePointer2, Plus, Redo2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface Props {
  zoom: number;
  setZoom: (z: number) => void;
  pan: boolean;
  setPan: (p: boolean) => void;
  colouring: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

const clampZoom = (z: number) => Math.max(0.5, Math.min(4, z));

function Tip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export function CanvasToolbar({ zoom, setZoom, pan, setPan, colouring, canUndo, canRedo, onUndo, onRedo }: Props) {
  return (
    <div
      role="toolbar"
      aria-label="Canvas"
      className="flex items-center gap-1 rounded-xl border bg-popover p-1 shadow-sm"
    >
      <ToggleGroup
        type="single"
        value={pan ? "pan" : "select"}
        onValueChange={(v) => v && setPan(v === "pan")}
        aria-label="Pointer"
      >
        <ToggleGroupItem value="select" aria-label={colouring ? "Colour" : "Select"}>
          <MousePointer2 />
        </ToggleGroupItem>
        <ToggleGroupItem value="pan" aria-label="Pan">
          <Hand />
        </ToggleGroupItem>
      </ToggleGroup>
      <Separator orientation="vertical" className="mx-1 data-vertical:h-5 data-vertical:self-center" />
      <Tip label="Zoom out">
        <Button variant="ghost" size="icon" aria-label="Zoom out" disabled={zoom <= 0.5} onClick={() => setZoom(clampZoom(zoom - 0.25))}>
          <Minus />
        </Button>
      </Tip>
      <output className="w-12 text-center text-sm tabular-nums" aria-label="Zoom level" data-testid="zoom-value">
        {Math.round(zoom * 100)}%
      </output>
      <Tip label="Zoom in">
        <Button variant="ghost" size="icon" aria-label="Zoom in" disabled={zoom >= 4} onClick={() => setZoom(clampZoom(zoom + 0.25))}>
          <Plus />
        </Button>
      </Tip>
      <Tip label="Fit to screen">
        <Button variant="ghost" size="icon" aria-label="Fit to screen" onClick={() => setZoom(1)}>
          <Maximize />
        </Button>
      </Tip>
      {colouring && (
        <>
          <Separator orientation="vertical" className="mx-1 data-vertical:h-5 data-vertical:self-center" />
          <Tip label="Undo">
            <Button variant="ghost" size="icon" aria-label="Undo" disabled={!canUndo} onClick={onUndo}>
              <Undo2 />
            </Button>
          </Tip>
          <Tip label="Redo">
            <Button variant="ghost" size="icon" aria-label="Redo" disabled={!canRedo} onClick={onRedo}>
              <Redo2 />
            </Button>
          </Tip>
        </>
      )}
    </div>
  );
}
