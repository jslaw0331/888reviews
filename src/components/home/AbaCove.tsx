import { useEffect, useRef } from 'react';
import { createAbaCove } from '../../lib/aba-cove-scene.js';

export default function AbaCove() {
    const tankRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const tank = tankRef.current;
        if (!tank) return;
        const cove = createAbaCove(tank);
        return () => cove.destroy();
    }, []);

    return (
        <div className="aba-hero__tank" id="aba-tank" ref={tankRef}>
            <canvas
                className="aba-hero__canvas"
                id="aba-canvas"
                role="img"
                aria-label="Drag a tentacle or the gold lens"
            />
            <div className="aba-hero__fx" aria-hidden="true" />
        </div>
    );
}
