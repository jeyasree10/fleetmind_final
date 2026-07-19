import React, { useEffect, useState } from "react";

export default function RoadPoles() {
    const [poles, setPoles] = useState([]);

    useEffect(() => {
        const path = document.getElementById("road-path");

        if (!path) return;

        const total = path.getTotalLength();
        const spacing = 90;

        const generated = [];

        for (let i = 0; i < total; i += spacing) {
            const p = path.getPointAtLength(i);
            const next = path.getPointAtLength(
                Math.min(i + 1, total)
            );

            const angle = Math.atan2(
                next.y - p.y,
                next.x - p.x
            );

            const nx = -Math.sin(angle);
            const ny = Math.cos(angle);

            const offset = 48;

            generated.push({
                left: {
                    x: p.x + nx * offset,
                    y: p.y + ny * offset
                },
                right: {
                    x: p.x - nx * offset,
                    y: p.y - ny * offset
                }
            });
        }

        setPoles(generated);
    }, []);

    return (
        <svg
            className="road-poles"
            viewBox="0 0 2400 720"
            width="100%"
            height="100%"
            preserveAspectRatio="xMidYMid meet"
        >
            {poles.map((pole, index) => (
                <React.Fragment key={index}>
                    {/* LEFT */}

                    <line
                        x1={pole.left.x}
                        y1={pole.left.y}
                        x2={pole.left.x}
                        y2={pole.left.y - 16}
                        stroke="#d1d5db"
                        strokeWidth="3"
                    />

                    <circle
                        cx={pole.left.x}
                        cy={pole.left.y - 16}
                        r="4"
                        fill="#ef4444"
                    />

                    {/* RIGHT */}

                    <line
                        x1={pole.right.x}
                        y1={pole.right.y}
                        x2={pole.right.x}
                        y2={pole.right.y - 16}
                        stroke="#d1d5db"
                        strokeWidth="3"
                    />

                    <circle
                        cx={pole.right.x}
                        cy={pole.right.y - 16}
                        r="4"
                        fill="#ffffff"
                    />
                </React.Fragment>
            ))}
        </svg>
    );
}