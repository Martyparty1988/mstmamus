import React, { useState, useRef, useEffect } from 'react';
import { Card } from '../../../shared';

export type TableSize = 'L' | 'M' | 'S';

export interface GridCell {
    row: number;
    col: number;
    size?: TableSize;
}

interface GridEditorProps {
    rows: number;
    columns: number;
    value: GridCell[];
    onChange: (cells: GridCell[]) => void;
}

export function GridEditor({ rows, columns, value, onChange }: GridEditorProps) {
    const [activeTool, setActiveTool] = useState<TableSize | 'eraser'>('L');
    const [isDragging, setIsDragging] = useState(false);

    // Map for fast lookups: "row-col" -> size
    const gridMap = new Map<string, TableSize>();
    value.forEach(cell => gridMap.set(`${cell.row}-${cell.col}`, cell.size!));

    const handleCellAction = (row: number, col: number) => {
        const key = `${row}-${col}`;
        const currentValue = gridMap.get(key);

        if (activeTool === 'eraser') {
            if (currentValue) {
                const newValue = value.filter(c => !(c.row === row && c.col === col));
                onChange(newValue);
            }
        } else {
            if (currentValue !== activeTool) {
                // Remove existing if any, then add new
                const newValue = value.filter(c => !(c.row === row && c.col === col));
                newValue.push({ row, col, size: activeTool });
                onChange(newValue);
            }
        }
    };

    const handlePointerDown = (row: number, col: number) => {
        setIsDragging(true);
        handleCellAction(row, col);
    };

    const handlePointerEnter = (row: number, col: number) => {
        if (isDragging) {
            handleCellAction(row, col);
        }
    };

    // Global pointer up to stop dragging even if released outside
    useEffect(() => {
        const handleUp = () => setIsDragging(false);
        window.addEventListener('pointerup', handleUp);
        return () => window.removeEventListener('pointerup', handleUp);
    }, []);

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
                <ToolButton
                    active={activeTool === 'L'}
                    onClick={() => setActiveTool('L')}
                    label="Velký (L)"
                    color="bg-blue-500"
                />
                <ToolButton
                    active={activeTool === 'M'}
                    onClick={() => setActiveTool('M')}
                    label="Střední (M)"
                    color="bg-purple-500"
                />
                <ToolButton
                    active={activeTool === 'S'}
                    onClick={() => setActiveTool('S')}
                    label="Malý (S)"
                    color="bg-emerald-500"
                />
                <div className="w-px bg-slate-200 dark:bg-slate-700 mx-1" />
                <ToolButton
                    active={activeTool === 'eraser'}
                    onClick={() => setActiveTool('eraser')}
                    label="Guma"
                    icon={<EraserIcon />}
                />
            </div>

            {/* Grid Canvas */}
            <div className="overflow-auto border border-slate-200/50 dark:border-slate-700/50 rounded-xl bg-slate-50 dark:bg-slate-900/50 p-4">
                <div
                    className="grid gap-1 mx-auto"
                    style={{
                        gridTemplateColumns: `repeat(${columns}, minmax(24px, 1fr))`,
                        width: 'fit-content',
                        userSelect: 'none',
                        touchAction: 'none', // Prevent scrolling while drawing
                    }}
                >
                    {Array.from({ length: rows * columns }).map((_, index) => {
                        const row = Math.floor(index / columns);
                        const col = index % columns;
                        const size = gridMap.get(`${row}-${col}`);

                        return (
                            <div
                                key={`${row}-${col}`}
                                onPointerDown={(e) => {
                                    e.preventDefault(); // Prevent touch scrolling
                                    handlePointerDown(row, col);
                                }}
                                onPointerEnter={() => handlePointerEnter(row, col)}
                                className={`
                  aspect-square rounded-sm border transition-colors cursor-pointer
                  ${getCellStyle(size)}
                  ${!size && 'hover:bg-slate-200 dark:hover:bg-slate-800'}
                `}
                                title={`R${row + 1}:C${col + 1}`}
                            />
                        );
                    })}
                </div>
            </div>

            <p className="text-xs text-center text-slate-500 dark:text-slate-400">
                Tažením myší nebo prstem kreslíte.
            </p>
        </div>
    );
}

function getCellStyle(size?: TableSize) {
    switch (size) {
        case 'L': return 'bg-blue-500 border-blue-600';
        case 'M': return 'bg-purple-500 border-purple-600';
        case 'S': return 'bg-emerald-500 border-emerald-600';
        default: return 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700';
    }
}

function ToolButton({ active, onClick, label, color, icon }: any) {
    return (
        <button
            onClick={onClick}
            className={`
        px-3 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap flex items-center gap-2
        ${active
                    ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-900 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-white/50 dark:hover:bg-slate-700/50'
                }
      `}
        >
            {color && <div className={`w-3 h-3 rounded-full ${color}`} />}
            {icon}
            {label}
        </button>
    );
}

function EraserIcon() {
    return (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
    );
}
