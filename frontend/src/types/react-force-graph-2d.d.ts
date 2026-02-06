declare module 'react-force-graph-2d' {
    import { FC } from 'react';

    interface ForceGraph2DProps {
        width?: number;
        height?: number;
        graphData?: {
            nodes: any[];
            links: any[];
        };
        backgroundColor?: string;
        nodeLabel?: string | ((node: any) => string);
        nodeColor?: string | ((node: any) => string);
        nodeRelSize?: number;
        linkDirectionalParticles?: number;
        linkDirectionalParticleSpeed?: number | ((d: any) => number);
        onEngineStop?: () => void;
        ref?: any;
    }

    const ForceGraph2D: FC<ForceGraph2DProps>;
    export default ForceGraph2D;
}
