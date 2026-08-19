import React from "react";

const MidHeader = () => {
  return (
    <div className="w-full py-2" style={{ fontFamily: 'Inter, sans-serif' }}>
      <div className="flex items-center justify-between px-1">
        <div>
          <h2 className="text-2xl font-bold text-slate-100">Emergency Operations</h2>
          <p className="mt-1 text-sm text-slate-300">
            Review incoming calls, assign clear priority levels, and close resolved incidents.
          </p>
        </div>
      </div>
    </div>
  );
};

export default MidHeader;
