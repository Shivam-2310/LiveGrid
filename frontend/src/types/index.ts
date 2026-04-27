export interface CellDto {
  x: number;
  y: number;
  ownerId: string | null;
  ownerName: string | null;
  ownerColor: string | null;
  updatedAt: string | null;
  version: number;
}

export interface GridSnapshot {
  width: number;
  height: number;
  cells: CellDto[];
}

export interface ClaimRequest {
  userId: string;
  userName: string;
  userColor: string;
  x: number;
  y: number;
}

export interface ClaimResponse {
  success: boolean;
  message: string;
  cell: CellDto;
}

export interface LeaderboardEntry {
  userId: string;
  userName: string;
  userColor: string;
  ownedCells: number;
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
}

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export interface User {
  id: string;
  name: string;
  color: string;
}

export interface ToastMsg {
  id: string;
  kind: 'success' | 'error' | 'info';
  text: string;
  ttlMs?: number;
}
