"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { CADRCalculator } from "@/features/indoor-air/cadr-calculator";
import { SavedRooms } from "@/features/indoor-air/saved-rooms";
import { SourceControlList } from "@/features/indoor-air/source-control-list";
import { useApi } from "@/lib/api/browser";
import { api } from "@/lib/api/endpoints";
import type { CreateRoomRequest, RoomProfileDomain, SourceControlGuidance } from "@/lib/api/types";
import { Activity, BookOpen, Calculator, Home } from "lucide-react";

type TabId = "calculator" | "rooms" | "guidance";

export default function IndoorAirPage() {
  const [activeTab, setActiveTab] = useState<TabId>("calculator");
  const [rooms, setRooms] = useState<RoomProfileDomain[]>([]);
  const [guidanceList, setGuidanceList] = useState<SourceControlGuidance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const client = useApi();

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [roomsRes, guidanceRes] = await Promise.all([
        api.listRooms(client).catch(() => [] as RoomProfileDomain[]),
        api.getSourceControlGuidance(client).catch(() => [] as SourceControlGuidance[]),
      ]);
      setRooms(roomsRes);
      setGuidanceList(guidanceRes);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load indoor air quality data");
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreateRoom = async (data: CreateRoomRequest) => {
    await api.createRoom(client, data);
    await loadData();
    setActiveTab("rooms");
  };

  const handleDeleteRoom = async (roomId: string) => {
    await api.deleteRoom(client, roomId);
    await loadData();
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="border-b border-border/80 pb-4">
        <div className="flex items-center gap-2.5">
          <Activity className="w-6 h-6 text-primary" />
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Indoor Air Quality Assistant
          </h1>
        </div>
        <p className="text-sm text-muted mt-1.5 max-w-2xl leading-relaxed">
          Scientific Clean Air Delivery Rate (CADR) sizing, room turnover monitoring, and zero-cost
          source control guidance.
        </p>
      </div>

      {error && (
        <Alert tone="danger" title="Error loading data">
          {error}
        </Alert>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center border-b border-border space-x-1 overflow-x-auto scrollbar-none pb-px">
        <button
          type="button"
          onClick={() => setActiveTab("calculator")}
          className={`shrink-0 flex items-center gap-2 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-medium border-b-2 transition-colors ${
            activeTab === "calculator"
              ? "border-primary text-primary font-semibold"
              : "border-transparent text-muted hover:text-foreground"
          }`}
        >
          <Calculator className="w-4 h-4" />
          CADR Sizing Calculator
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("rooms")}
          className={`shrink-0 flex items-center gap-2 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-medium border-b-2 transition-colors ${
            activeTab === "rooms"
              ? "border-primary text-primary font-semibold"
              : "border-transparent text-muted hover:text-foreground"
          }`}
        >
          <Home className="w-4 h-4" />
          Saved Rooms & Purifiers ({rooms.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("guidance")}
          className={`shrink-0 flex items-center gap-2 px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-medium border-b-2 transition-colors ${
            activeTab === "guidance"
              ? "border-primary text-primary font-semibold"
              : "border-transparent text-muted hover:text-foreground"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Source Control Catalog ({guidanceList.length})
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-3">
          <Spinner className="size-6 text-primary" />
          <p className="text-sm text-muted">Loading indoor air assistant...</p>
        </div>
      ) : (
        <div>
          {activeTab === "calculator" && (
            <CADRCalculator
              onSaveToProfile={async (roomData) => {
                await handleCreateRoom({
                  name: `Room (${roomData.length_m}m × ${roomData.width_m}m)`,
                  room_type: "bedroom",
                  length_m: roomData.length_m,
                  width_m: roomData.width_m,
                  height_m: roomData.height_m,
                  target_ach: roomData.target_ach,
                  purifier_cadr_cmh: roomData.purifier_cadr_cmh,
                });
              }}
            />
          )}

          {activeTab === "rooms" && (
            <SavedRooms
              rooms={rooms}
              onCreateRoom={handleCreateRoom}
              onDeleteRoom={handleDeleteRoom}
              loading={loading}
            />
          )}

          {activeTab === "guidance" && <SourceControlList guidanceList={guidanceList} />}
        </div>
      )}
    </div>
  );
}
