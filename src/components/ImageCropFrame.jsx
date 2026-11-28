import { useRef, useState } from 'react';

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export default function ImageCropFrame({
  src,
  focusX = 50,
  focusY = 50,
  zoom = 1,
  onChange,
  shape = 'square',
}) {
  const drag = useRef(null);
  const [dragging, setDragging] = useState(false);

  function start(e) {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDragging(true);
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      fx: focusX,
      fy: focusY,
      w: e.currentTarget.clientWidth || 1,
      h: e.currentTarget.clientHeight || 1,
    };
  }

  function move(e) {
    const d = drag.current;
    if (!d) return;
    // Dibagi zoom supaya gerakan terasa 1:1 dengan gambar yang sedang tampil.
    const z = zoom || 1;
    onChange({
      focusX: Number(clamp(d.fx - ((e.clientX - d.x) / d.w) * (100 / z), 0, 100).toFixed(1)),
      focusY: Number(clamp(d.fy - ((e.clientY - d.y) / d.h) * (100 / z), 0, 100).toFixed(1)),
    });
  }

  function end() {
    drag.current = null;
    setDragging(false);
  }

  return (
    <div
      className={`admin-crop-frame ${shape === 'wide' ? 'is-wide' : 'is-square'} ${
        dragging ? 'is-dragging' : ''
      }`}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <img
        src={src}
        alt=""
        draggable={false}
        style={{
          objectPosition: `${focusX}% ${focusY}%`,
          transform: `scale(${zoom})`,
          transformOrigin: `${focusX}% ${focusY}%`,
        }}
      />
      <span className="admin-crop-badge" aria-hidden="true">
        ✥ Tarik untuk geser
      </span>
    </div>
  );
}