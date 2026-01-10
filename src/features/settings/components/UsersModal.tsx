/**
 * Users Modal for Admin Management
 */
import React, { useState, useEffect, useMemo } from 'react';
import {
    Modal,
    ModalHeader,
    ModalContent,
    ModalFooter,
    Input,
    Button,
    Avatar,
    LoadingSpinner,
    EmptyState,
} from '../../../shared';
import { useChatUsers } from '../../../application/hooks/useChat';
import type { ChatUserVM } from '../../../application/view-models/chat-vm';

export interface UsersModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function UsersModal({ isOpen, onClose }: UsersModalProps) {
    const { users, loadUsers } = useChatUsers();
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        if (isOpen) {
            loadUsers();
        }
    }, [isOpen, loadUsers]);

    const filteredUsers = useMemo(() => {
        if (!users.data) return [];
        if (!searchQuery) return users.data;

        const query = searchQuery.toLowerCase();
        return users.data.filter(
            (u) =>
                u.name.toLowerCase().includes(query) ||
                u.role.toLowerCase().includes(query)
        );
    }, [users.data, searchQuery]);

    return (
        <Modal isOpen={isOpen} onClose={onClose} size="lg">
            <ModalHeader title="Seznam zaměstnanců" onClose={onClose} />
            <ModalContent className="p-0">
                <div className="p-4 border-b border-slate-200 dark:border-slate-700">
                    <Input
                        placeholder="Hledat..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        variant="solid"
                    />
                </div>

                <div className="max-h-[60vh] overflow-y-auto p-4">
                    {users.status === 'loading' ? (
                        <div className="flex justify-center p-8"><LoadingSpinner /></div>
                    ) : filteredUsers.length === 0 ? (
                        <EmptyState title="Žádní uživatelé" description="Nikdo nebyl nalezen." />
                    ) : (
                        <div className="space-y-2">
                            {filteredUsers.map(user => (
                                <div key={user.id} className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                                    <Avatar name={user.name} status={user.isOnline ? 'online' : 'offline'} />
                                    <div className="flex-1">
                                        <p className="font-medium text-slate-900 dark:text-white">{user.name}</p>
                                        <p className="text-xs text-slate-500 uppercase tracking-wide">{user.role}</p>
                                    </div>
                                    {/* Here we could add Edit/Delete buttons in the future */}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </ModalContent>
            <ModalFooter>
                <Button onClick={onClose} fullWidth>Zavřít</Button>
            </ModalFooter>
        </Modal>
    );
}
