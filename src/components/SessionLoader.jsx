import React from "react";
import "./SessionLoader.css";

export default function SessionLoader() {
  return (
    <div className="session-loader">
      <div className="loader-content">

        <div className="jewel-scene">
          {/* شکل متغیر پشت Jewel */}
          <div className="jewel-glow" />

          {/* حلقه چرخان */}
          <div className="jewel-orbit">
            <span />
          </div>

          {/* خود Jewel */}
          <div className="jewel-icon">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              width="58"
              height="58"
            >
              <g className="jewel-rotation">
                <path
                  d="M3.9286 10.07879 10.0848 3.9226a3.1499 3.1499 0 0 1 3.22287-.761l5.01508 1.6712a3.15131 3.15131 0 0 1 2.15081 2.8383l.53009 11.12747a2.1 2.1 0 0 1-2.19758 2.19758L7.67859 20.46607a3.14945 3.14945 0 0 1-2.83829-2.15081L3.1691 13.30018a3.14441 3.14441 0 0 1 .7595-3.22139Z"
                  fill="currentColor"
                  opacity=".25"
                />

                <path
                  d="m10.71883 15.16738-4.71515 4.71515a3.13706 3.13706 0 0 0 1.67343.585l6.18218.29474 4.9453.23535a2.07378 2.07378 0 0 0 1.3616-.43061Z"
                  fill="currentColor"
                />

                <path
                  d="m19.88853 5.99768-4.71515 4.71515 5.39892 9.44811a2.07383 2.07383 0 0 0 .43061-1.36161l-.23535-4.9453-.29474-6.18218a3.14711 3.14711 0 0 0-.58438-1.67447Z"
                  fill="currentColor"
                />

                <path
                  d="m10.71883 15.16738 4.45455-4.45455-3.47529-7.64625a3.135 3.135 0 0 0-1.61329.856L3.9286 10.07879a3.135 3.135 0 0 0-.856 1.6133Z"
                  fill="currentColor"
                />
              </g>
            </svg>
          </div>
        </div>

        <div className="loader-text">
          <h2>میداس سرمایه</h2>
          <p>در حال بررسی اطلاعات کاربری شما</p>
          <div className="loader-dots">
            <span />
            <span />
            <span />
          </div>
        </div>

      </div>
    </div>
  );
}