import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  BufferGeometry,
  Line as ThreeLine,
  LineBasicMaterial,
  LineDashedMaterial,
  Mesh,
  Vector3,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type {
  ThreatGraphEdge,
  ThreatGraphNode,
} from '@/src/services/threatGraph';
import {
  relationshipColors,
  riskColors,
} from '@/src/services/threatGraphPalette';

function GraphOrb({
  node,
  position,
  selected,
  reducedMotion,
  onSelect,
  onHover,
}: {
  node: ThreatGraphNode;
  position: [number, number, number];
  selected: boolean;
  reducedMotion: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const meshRef = useRef<Mesh>(null);
  const phase = useMemo(
    () => Array.from(node.id).reduce((sum, character) => sum + character.charCodeAt(0), 0) % 628 / 100,
    [node.id],
  );
  const color = riskColors[node.riskLevel];
  const radius = node.kind === 'report' ? 0.2 : 0.125;

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const pulse = reducedMotion ? 0 : Math.sin(clock.elapsedTime * 1.5 + phase) * 0.035;
    meshRef.current.scale.setScalar((selected ? 1.24 : 1) + pulse);
  });

  return (
    <group position={position}>
      <mesh scale={selected ? 2.35 : 1.9}>
        <sphereGeometry args={[radius, 12, 12]} />
        <meshBasicMaterial color={color} transparent opacity={selected ? 0.2 : 0.09} depthWrite={false} />
      </mesh>
      <mesh
        ref={meshRef}
        onClick={(event) => {
          event.stopPropagation();
          onSelect(node.id);
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          onHover(node.id);
        }}
        onPointerOut={() => onHover(null)}
      >
        {node.kind === 'report'
          ? <sphereGeometry args={[radius, 18, 18]} />
          : <icosahedronGeometry args={[radius, 0]} />}
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={selected ? 0.9 : 0.55}
          metalness={0.18}
          roughness={0.36}
        />
      </mesh>
      {selected && (
        <mesh scale={2.8}>
          <sphereGeometry args={[radius, 16, 16]} />
          <meshBasicMaterial color={color} wireframe transparent opacity={0.48} />
        </mesh>
      )}
    </group>
  );
}

function GraphConnection({
  edge,
  positions,
  activeNodeId,
}: {
  edge: ThreatGraphEdge;
  positions: Map<string, [number, number, number]>;
  activeNodeId: string | null;
}) {
  const start = positions.get(edge.sourceId);
  const end = positions.get(edge.targetId);
  const line = useMemo(() => {
    if (!start || !end) return null;
    const geometry = new BufferGeometry().setFromPoints([
      new Vector3(...start),
      new Vector3(...end),
    ]);
    const color = relationshipColors[edge.indicatorType];
    const material = edge.certainty === 'possible'
      ? new LineDashedMaterial({
          color,
          transparent: true,
          opacity: 0.46,
          dashSize: 0.14,
          gapSize: 0.12,
        })
      : new LineBasicMaterial({
          color,
          transparent: true,
          opacity: edge.certainty === 'confirmed' ? 0.62 : 0.28,
        });
    const connection = new ThreeLine(geometry, material);
    if (edge.certainty === 'possible') connection.computeLineDistances();
    return connection;
  }, [edge.certainty, edge.indicatorType, end, start]);

  useEffect(() => () => {
    line?.geometry.dispose();
    line?.material.dispose();
  }, [line]);

  useEffect(() => {
    if (!line) return;
    line.material.opacity = activeNodeId === null ||
      activeNodeId === edge.sourceId ||
      activeNodeId === edge.targetId
      ? edge.certainty === 'confirmed' ? 0.7 : 0.52
      : 0.08;
  }, [activeNodeId, edge.certainty, edge.sourceId, edge.targetId, line]);

  return line ? <primitive object={line} /> : null;
}

function CameraControls({
  resetToken,
  reducedMotion,
}: {
  resetToken: number;
  reducedMotion: boolean;
}) {
  const { camera, gl } = useThree();
  const controls = useMemo(() => {
    const instance = new OrbitControls(camera, gl.domElement);
    instance.enableDamping = !reducedMotion;
    instance.dampingFactor = 0.075;
    instance.enablePan = true;
    instance.enableRotate = true;
    instance.enableZoom = true;
    instance.minDistance = 4;
    instance.maxDistance = 18;
    instance.rotateSpeed = 0.58;
    instance.target.set(0, 0, 0);
    return instance;
  }, [camera, gl, reducedMotion]);

  useEffect(() => {
    controls.update();
    return () => controls.dispose();
  }, [controls]);

  useEffect(() => {
    camera.position.set(0, 0, 10);
    controls.target.set(0, 0, 0);
    controls.update();
  }, [camera, controls, resetToken]);

  useFrame(() => controls.update());
  return null;
}

function ThreatGraphScene({
  nodes,
  edges,
  positions,
  selectedNodeId,
  reducedMotion,
  resetToken,
  onSelect,
  onHover,
}: {
  nodes: ThreatGraphNode[];
  edges: ThreatGraphEdge[];
  positions: Map<string, [number, number, number]>;
  selectedNodeId: string | null;
  reducedMotion: boolean;
  resetToken: number;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  return (
    <>
      <ambientLight intensity={0.75} />
      <pointLight color="#20A890" intensity={18} position={[4, 5, 6]} distance={22} />
      <gridHelper args={[14, 14, '#20A890', '#17304A']} position={[0, -4.4, 0]} />
      {edges.map((edge) => (
        <GraphConnection
          key={edge.id}
          edge={edge}
          positions={positions}
          activeNodeId={selectedNodeId}
        />
      ))}
      {nodes.map((node) => {
        const position = positions.get(node.id);
        if (!position) return null;
        return (
          <GraphOrb
            key={node.id}
            node={node}
            position={position}
            selected={selectedNodeId === node.id}
            reducedMotion={reducedMotion}
            onSelect={onSelect}
            onHover={onHover}
          />
        );
      })}
      <CameraControls resetToken={resetToken} reducedMotion={reducedMotion} />
    </>
  );
}

export default function ThreatGraph3D({
  nodes,
  edges,
  positions,
  selectedNodeId,
  reducedMotion,
  resetToken,
  onSelect,
  onClearSelection,
  onHover,
}: {
  nodes: ThreatGraphNode[];
  edges: ThreatGraphEdge[];
  positions: Map<string, [number, number, number]>;
  selectedNodeId: string | null;
  reducedMotion: boolean;
  resetToken: number;
  onSelect: (id: string) => void;
  onClearSelection: () => void;
  onHover: (id: string | null) => void;
}) {
  return (
    <Canvas
      camera={{ position: [0, 0, 10], fov: 48 }}
      dpr={[1, 1.35]}
      gl={{ alpha: true, antialias: false, powerPreference: 'low-power' }}
      frameloop="always"
      onPointerMissed={onClearSelection}
      aria-label="Interactive three-dimensional threat relationship graph"
    >
      <ThreatGraphScene
        nodes={nodes}
        edges={edges}
        positions={positions}
        selectedNodeId={selectedNodeId}
        reducedMotion={reducedMotion}
        resetToken={resetToken}
        onSelect={onSelect}
        onHover={onHover}
      />
    </Canvas>
  );
}
