import React from "react";
import { MapContainer, TileLayer } from "react-leaflet";
import { MdCall } from "react-icons/md";
import { AiFillCloseCircle } from "react-icons/ai";

const PRIORITY_META = {
  Incoming: {
    title: "Incoming",
    badge: "bg-slate-700 text-white",
    accent: "border-slate-400",
  },
  1: {
    title: "P1 Critical",
    badge: "bg-red-700 text-white",
    accent: "border-red-500",
  },
  2: {
    title: "P2 Urgent",
    badge: "bg-orange-500 text-white",
    accent: "border-orange-400",
  },
  3: {
    title: "P3 High",
    badge: "bg-amber-400 text-slate-900",
    accent: "border-amber-400",
  },
  4: {
    title: "P4 Medium",
    badge: "bg-sky-500 text-white",
    accent: "border-sky-400",
  },
  5: {
    title: "P5 Low",
    badge: "bg-emerald-500 text-white",
    accent: "border-emerald-400",
  },
};

const PriorityCards = ({
  priority,
  priorityCard,
  updateLabel,
  selectedCard,
  setSelectedCard,
  onResolve,
}) => {
  const meta = PRIORITY_META[priority] || PRIORITY_META.Incoming;

  const filteredCards = priorityCard.filter((card) => {
    const cardPriority = Number(card.priority ?? 0);
    const columnPriority = Number(priority);
    return (
      (priority === "Incoming" && cardPriority === 0) ||
      (priority !== "Incoming" && cardPriority === columnPriority)
    );
  });

  const renderMap = (coordinates) => {
    const center = coordinates
      ? [coordinates.lat, coordinates.lon]
      : [43.6534817, -79.38393473];

    return (
      <MapContainer
        center={center}
        zoom={coordinates ? 16 : 12}
        scrollWheelZoom={false}
        key={`${center[0]}-${center[1]}`}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="http://osm.org/copyright">OpenStreetMap</a> contributors'
        />
      </MapContainer>
    );
  };

  const transcriptLines = (text) => (text || "").split("\n");

  return (
    <div className={`rounded-xl border-2 ${meta.accent} bg-white/95 p-3 shadow-sm`}>
      <h3 className="mb-3 flex items-center justify-between text-sm font-bold text-slate-900">
        <span>{meta.title}</span>
        <span className={`rounded-full px-2 py-1 text-xs font-bold ${meta.badge}`}>
          {priority === "Incoming" ? "Unassigned" : `Level ${priority}`}
        </span>
      </h3>

      {filteredCards.length === 0 && (
        <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-500">
          No cases in this lane.
        </p>
      )}

      {filteredCards.map((card) => {

        if (card.id === selectedCard) {
          return (
            <div
              key={card.id}
              className="relative mb-3 rounded-lg border border-slate-300 bg-white p-4 text-xs shadow"
            >
              <AiFillCloseCircle
                onClick={() => setSelectedCard(false)}
                className="absolute right-2 top-2 cursor-pointer text-lg text-slate-500 hover:text-slate-800"
              />

              <div className="flex items-center gap-2">
                <h3 className="py-2 text-sm font-bold text-slate-900">{card.name}</h3>
                <MdCall className="h-4 w-4" />
              </div>

              <div className="text-xs">
                <div className="flex flex-wrap items-center gap-3 text-slate-700">
                  <h3 className="text-sm font-semibold">Priority</h3>
                  <select
                    value={card.priority}
                    placeholder="select priority level"
                    onChange={updateLabel}
                    className="rounded-full border border-slate-300 bg-slate-100 px-3 py-1 font-bold text-slate-800"
                  >
                    <option value={0}>0</option>
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                    <option value={3}>3</option>
                    <option value={4}>4</option>
                    <option value={5}>5</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-3 py-2 text-slate-700">
                  <h3 className="text-sm font-semibold">Number</h3>
                  <h3 className="rounded-full bg-slate-100 px-2 py-1 font-bold text-slate-700">
                    {card.number}
                  </h3>
                  <h3 className="text-sm font-semibold">Status</h3>
                  <h3 className="rounded-full bg-slate-100 px-2 py-1 font-bold text-slate-700">
                    {card.status}
                  </h3>
                  <h3 className="text-sm font-semibold">Emergency</h3>
                  <h3 className="rounded-full bg-rose-100 px-2 py-1 text-center font-bold text-rose-700">
                    {card.emergency}
                  </h3>
                </div>

                <div className="py-2 text-slate-700">
                  {card.summary && (
                    <div className="mb-3 rounded-md border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900">
                      <h3 className="mb-1 text-sm font-bold">Call Summary</h3>
                      <p>{card.summary}</p>
                    </div>
                  )}
                  <h3 className="text-sm font-bold text-slate-900">Transcript</h3>
                  <div className="max-h-44 overflow-y-auto rounded-md border border-slate-200 bg-slate-50 p-2 text-sm">
                    {transcriptLines(card.transcript).map((line, index) => {
                      if (line.includes("Dispatcher: ")) {
                        return (
                          <p key={`d-${card.id}-${index}`}>
                            <span className="font-bold">Dispatcher: </span>
                            {line.replace("Dispatcher: ", "")}
                          </p>
                        );
                      }

                      if (line.includes("Caller: ")) {
                        return (
                          <p key={`c-${card.id}-${index}`}>
                            <span className="font-bold">Caller: </span>
                            {line.replace("Caller: ", "")}
                          </p>
                        );
                      }

                      return null;
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 py-1 text-slate-700">
                  <h3 className="text-sm font-semibold">Location</h3>
                  <h3 className="rounded-full bg-sky-100 px-2 py-1 text-center font-bold text-sky-700">
                    {card.location}
                  </h3>
                  <h3 className="text-xs text-slate-500">
                    {card.createdAt ? new Date(card.createdAt).toLocaleString() : ""}
                  </h3>
                </div>

                <div className="h-56 w-full">{renderMap(card.coordinates)}</div>

                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => onResolve(card.id)}
                    className="rounded-md border border-emerald-600 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    Resolve Case
                  </button>
                </div>
              </div>
            </div>
          );
        }

        return (
          <div
            key={card.id}
            onClick={() => setSelectedCard(card.id)}
            className="mb-3 cursor-pointer rounded-lg border border-slate-300 bg-white p-3 text-xs shadow-sm transition hover:shadow"
          >
            <h3 className="min-w-[240px] py-2 text-sm font-bold text-slate-900">
              {card.name}
            </h3>

            <div className="text-xs">
              <div className="mt-2 flex flex-wrap items-center gap-3 text-slate-700">
                <h3 className="text-sm font-semibold">Number</h3>
                <h3 className="rounded-full bg-slate-100 px-2 py-1 font-bold text-slate-700">
                  {card.number}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-3 py-2 text-slate-700">
                <h3 className="text-sm font-semibold">Status</h3>
                <h3 className="rounded-full bg-slate-100 px-2 py-1 font-bold text-slate-700">
                  {card.status}
                </h3>
                <h3 className="text-sm font-semibold">Emergency</h3>
                <h3 className="rounded-full bg-rose-100 px-2 py-1 text-center font-bold text-rose-700">
                  {card.emergency}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-slate-700">
                <h3 className="text-sm font-semibold">Location</h3>
                <h3 className="rounded-full bg-sky-100 px-2 py-1 text-center font-bold text-sky-700">
                  {card.location}
                </h3>
                <h3 className="text-xs text-slate-500">
                  {card.createdAt ? new Date(card.createdAt).toLocaleString() : ""}
                </h3>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default PriorityCards;
