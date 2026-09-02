import { useEffect, useRef } from "react";
import type { FutureSample, Simulation } from "../sim/types";
import { GraphScene } from "./scene";

interface Props {
  sim: Simulation;
  selectedId: string | null;
  onSelectNode: (id: string | null) => void;
  onHoverNode?: (id: string | null) => void;
  onFuturePick?: (picks: { title: string; weight: number; hue: number }[]) => void;
  flyToId: string | null;
  futures: FutureSample[] | null;
  focusTimeline: string | null;
  maxDepth: number;
  recenterSignal: number;
  focusNodeId: string | null;
  focusSignal: number;
  hereLabel: string;
  pulseNodeId: string | null;
  pulseStrength: number;
  pulseSignal: number;
  sceneRef?: (scene: GraphScene | null) => void;
}

export default function GraphCanvas(props: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<GraphScene | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const scene = new GraphScene(canvasRef.current);
    sceneRef.current = scene;
    scene.onSelect = props.onSelectNode;
    if (props.onHoverNode) scene.onHoverChange = props.onHoverNode;
    if (props.onFuturePick) scene.onFuturePick = props.onFuturePick;
    props.sceneRef?.(scene);
    return () => {
      scene.dispose();
      props.sceneRef?.(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep callbacks fresh without re-creating the scene.
  useEffect(() => {
    if (sceneRef.current) sceneRef.current.onSelect = props.onSelectNode;
  }, [props.onSelectNode]);
  useEffect(() => {
    if (sceneRef.current && props.onHoverNode) sceneRef.current.onHoverChange = props.onHoverNode;
  }, [props.onHoverNode]);
  useEffect(() => {
    if (sceneRef.current && props.onFuturePick) sceneRef.current.onFuturePick = props.onFuturePick;
  }, [props.onFuturePick]);

  useEffect(() => { sceneRef.current?.setSim(props.sim); }, [props.sim]);
  useEffect(() => { sceneRef.current?.setSelected(props.selectedId); }, [props.selectedId]);
  useEffect(() => { sceneRef.current?.flyButterflyTo(props.flyToId); }, [props.flyToId]);
  useEffect(() => { sceneRef.current?.setFutures(props.futures); }, [props.futures]);
  useEffect(() => { sceneRef.current?.setFocusTimeline(props.focusTimeline); }, [props.focusTimeline]);
  useEffect(() => { sceneRef.current?.setMaxDepth(props.maxDepth); }, [props.maxDepth]);
  useEffect(() => {
    if (props.recenterSignal > 0) sceneRef.current?.recenter();
  }, [props.recenterSignal]);
  useEffect(() => {
    if (props.focusSignal > 0) sceneRef.current?.focusOn(props.focusNodeId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.focusSignal]);
  useEffect(() => {
    if (props.pulseSignal > 0) sceneRef.current?.pulseAt(props.pulseNodeId, props.pulseStrength);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.pulseSignal]);
  useEffect(() => {
    if (sceneRef.current) sceneRef.current.hereLabel = props.hereLabel;
  }, [props.hereLabel]);

  return <canvas ref={canvasRef} className="graph-canvas" />;
}
