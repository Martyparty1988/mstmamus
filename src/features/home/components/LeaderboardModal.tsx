/**
 * MST Feature - Leaderboard Modal
 * 
 * Modální okno s žebříčkem pracovníků.
 */

import React, { useState } from 'react';
import {
    Modal,
    ModalHeader,
    ModalContent,
    ModalFooter,
    Button,
    Tabs,
    Avatar,
    LoadingScreen,
    EmptyState,
} from '../../../shared';
import { useLeaderboard, type LeaderboardItem } from '../../../application/hooks/useLeaderboardData';

/**
 * Props
 */
export interface LeaderboardModalProps {
    isOpen: boolean;
    onClose: () => void;
}

/**
 * Leaderboard Item Row
 */
function LeaderboardRow({ item, isCurrentUser }: { item: LeaderboardItem; isCurrentUser?: boolean }) {
    const isTop3 = item.rank <= 3;

    return (
        <div className={`
      flex items-center gap-3 p-3 rounded-xl mb-2
      ${isCurrentUser
                ? 'bg-brand-50 dark:bg-brand-900/20 border border-brand-100 dark:border-brand-800'
                : 'bg-white/50 dark:bg-slate-800/50'}
    `}>
            {/* Rank */}
            <div className={`
        w-8 h-8 flex-shrink-0 flex items-center justify-center rounded-full font-bold text-sm
        ${item.rank === 1 ? 'bg-yellow-100 text-yellow-700' :
                    item.rank === 2 ? 'bg-slate-200 text-slate-700' :
                        item.rank === 3 ? 'bg-orange-100 text-orange-800' :
                            'text-slate-500'}
      `}>
                {item.rank === 1 ? '🥇' : item.rank === 2 ? '🥈' : item.rank === 3 ? '🥉' : item.rank}
            </div>

            {/* Avatar */}
            <Avatar
                src={item.avatar}
                name={item.name}
                size="sm"
            />

            {/* Name */}
            <div className="flex-1 min-w-0">
                <p className={`font-medium truncate ${isCurrentUser ? 'text-brand-700 dark:text-brand-300' : 'text-slate-900 dark:text-white'}`}>
                    {item.name} {isCurrentUser && '(Ty)'}
                </p>
            </div>

            {/* Score */}
            <div className="text-right">
                <p className="text-lg font-bold text-slate-900 dark:text-white">
                    {item.score}
                </p>
                <p className="text-xs text-slate-500">stolů</p>
            </div>
        </div>
    );
}

/**
 * LeaderboardModal Component
 */
export function LeaderboardModal({ isOpen, onClose }: LeaderboardModalProps) {
    const [activeTab, setActiveTab] = useState<'today' | 'week'>('week');
    const { items, loading } = useLeaderboard(activeTab);

    return (
        <Modal isOpen={isOpen} onClose={onClose} size="md">
            <ModalHeader title="Žebříček" onClose={onClose} />

            <ModalContent className="p-0 min-h-[400px]">
                {/* Tabs */}
                <div className="px-4 pt-4">
                    <Tabs
                        tabs={[
                            { id: 'today', label: 'Dnes' },
                            { id: 'week', label: 'Týden' },
                        ]}
                        activeTab={activeTab}
                        onChange={(id) => setActiveTab(id as 'today' | 'week')}
                        fullWidth
                        variant="pills"
                    />
                </div>

                {/* Content */}
                <div className="p-4 overflow-y-auto max-h-[60vh]">
                    {loading ? (
                        <div className="py-12">
                            <LoadingScreen message="Načítám žebříček..." />
                        </div>
                    ) : items.length === 0 ? (
                        <EmptyState
                            title="Žádná data"
                            description="Zatím nikdo nic neudělal. Buďte první!"
                            className="py-12"
                        />
                    ) : (
                        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                            {items.map((item) => (
                                <LeaderboardRow key={item.id} item={item} />
                            ))}
                        </div>
                    )}
                </div>
            </ModalContent>

            <ModalFooter>
                <Button onClick={onClose} fullWidth variant="secondary">
                    Zavřít
                </Button>
            </ModalFooter>
        </Modal>
    );
}
