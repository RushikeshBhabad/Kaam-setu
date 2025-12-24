'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Send, ArrowLeft, Loader2, User, Phone, Video, MoreVertical,
  Image as ImageIcon, Paperclip, CheckCheck, Check
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { chatApi } from '@/lib/api';
import socketService from '@/lib/socket';

export default function ChatsPage() {
  const router = useRouter();
  const { user, isAuthenticated, _hasHydrated } = useAuthStore();
  const [selectedChat, setSelectedChat] = useState<any>(null);
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (_hasHydrated && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, _hasHydrated, router]);

  useEffect(() => {
    if (user?.id) {
      const token = localStorage.getItem('token');
      if (token) {
        const socket = socketService.connectSocket(token);

        socket.on('new_message', (data: any) => {
          queryClient.invalidateQueries({ queryKey: ['messages', selectedChat?.id] });
          queryClient.invalidateQueries({ queryKey: ['chats'] });
        });

        socket.on('user_typing', (data: any) => {
          if (data.chatId === selectedChat?.id && data.userId !== user.id) {
            setIsTyping(true);
            setTimeout(() => setIsTyping(false), 2000);
          }
        });

        return () => {
          socketService.disconnectSocket();
        };
      }
    }
  }, [user?.id, selectedChat?.id, queryClient]);

  const { data: chatsData, isLoading: chatsLoading } = useQuery({
    queryKey: ['chats'],
    queryFn: () => chatApi.getChats(),
    enabled: isAuthenticated,
  });

  const { data: messagesData, isLoading: messagesLoading } = useQuery({
    queryKey: ['messages', selectedChat?.id],
    queryFn: () => chatApi.getMessages(selectedChat?.id),
    enabled: !!selectedChat?.id,
  });

  const sendMessageMutation = useMutation({
    mutationFn: (content: string) => chatApi.sendMessage(selectedChat.id, { content }),
    onSuccess: () => {
      setMessage('');
      queryClient.invalidateQueries({ queryKey: ['messages', selectedChat?.id] });
      // Socket broadcast is handled by the backend after message creation
    },
  });

  const chats = chatsData?.data?.data || [];
  const messages = messagesData?.data?.data || [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (selectedChat?.id) {
      socketService.joinChat(selectedChat.id);
    }
  }, [selectedChat?.id]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !selectedChat) return;
    sendMessageMutation.mutate(message.trim());
  };

  const handleTyping = () => {
    if (selectedChat?.id) {
      socketService.startTyping(selectedChat.id);
    }
  };

  const getOtherUser = (chat: any) => {
    if (user?.role === 'CUSTOMER') {
      // Customer is chatting with provider
      const providerUser = chat.booking?.provider?.user;
      if (providerUser) {
        return {
          ...providerUser,
          name: `${providerUser.firstName || ''} ${providerUser.lastName || ''}`.trim() || 
                chat.booking?.provider?.businessName || 
                chat.booking?.serviceType?.name || 'Provider'
        };
      }
      return { name: chat.booking?.provider?.businessName || chat.booking?.serviceType?.name || 'Provider' };
    } else {
      // Provider is chatting with customer
      const customer = chat.booking?.customer;
      if (customer) {
        return {
          ...customer,
          name: `${customer.firstName || ''} ${customer.lastName || ''}`.trim() || 'Customer'
        };
      }
      return { name: 'Customer' };
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin h-8 w-8 text-primary-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary-50 flex flex-col">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="container mx-auto px-4">
          <div className="flex items-center h-16">
            <button onClick={() => router.back()} className="mr-4 p-2 hover:bg-secondary-100 rounded-lg">
              <ArrowLeft size={24} />
            </button>
            <Link href="/" className="text-2xl font-bold text-primary-600">
              KaamSetu
            </Link>
            <span className="ml-4 text-secondary-600">Messages</span>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Chat List */}
        <div className={`w-full md:w-80 bg-white border-r ${selectedChat ? 'hidden md:block' : ''}`}>
          <div className="p-4 border-b">
            <h2 className="font-semibold text-lg">Conversations</h2>
          </div>
          
          {chatsLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="animate-spin h-6 w-6 text-primary-600" />
            </div>
          ) : chats.length > 0 ? (
            <div className="overflow-y-auto">
              {chats.map((chat: any) => {
                const otherUser = getOtherUser(chat);
                const serviceName = chat.booking?.serviceType?.name || 'Service';
                const bookingNumber = chat.booking?.bookingNumber;
                return (
                  <button
                    key={chat.id}
                    onClick={() => setSelectedChat(chat)}
                    className={`w-full p-4 flex items-center gap-3 hover:bg-secondary-50 transition-colors ${
                      selectedChat?.id === chat.id ? 'bg-primary-50' : ''
                    }`}
                  >
                    <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                      {otherUser?.avatar ? (
                        <img src={otherUser.avatar} alt={otherUser.name} className="w-full h-full rounded-full object-cover" />
                      ) : (
                        <User size={20} className="text-primary-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0 text-left">
                      <div className="flex items-center justify-between">
                        <span className="font-medium truncate">{otherUser?.name}</span>
                        <span className="text-xs text-secondary-500">
                          {chat.lastMessage?.createdAt && 
                            new Date(chat.lastMessage.createdAt).toLocaleTimeString('en-IN', { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })
                          }
                        </span>
                      </div>
                      <p className="text-xs text-primary-600 truncate mb-0.5">
                        {serviceName} {bookingNumber ? `• #${bookingNumber}` : ''}
                      </p>
                      <p className="text-sm text-secondary-500 truncate">
                        {chat.lastMessage?.content || 'No messages yet'}
                      </p>
                    </div>
                    {chat.unreadCount > 0 && (
                      <span className="w-5 h-5 bg-primary-600 text-white text-xs rounded-full flex items-center justify-center">
                        {chat.unreadCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center">
              <div className="text-4xl mb-3">💬</div>
              <p className="text-secondary-500">No conversations yet</p>
            </div>
          )}
        </div>

        {/* Chat Messages */}
        {selectedChat ? (
          <div className="flex-1 flex flex-col bg-secondary-50">
            {/* Chat Header */}
            <div className="bg-white p-4 border-b flex items-center gap-4">
              <button 
                onClick={() => setSelectedChat(null)}
                className="md:hidden p-2 hover:bg-secondary-100 rounded-lg"
              >
                <ArrowLeft size={20} />
              </button>
              <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                <User size={18} className="text-primary-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium">{getOtherUser(selectedChat)?.name}</h3>
                <p className="text-sm text-secondary-500">
                  {selectedChat.booking?.serviceType?.name}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button className="p-2 hover:bg-secondary-100 rounded-lg text-secondary-600">
                  <Phone size={20} />
                </button>
                <button className="p-2 hover:bg-secondary-100 rounded-lg text-secondary-600">
                  <MoreVertical size={20} />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messagesLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="animate-spin h-6 w-6 text-primary-600" />
                </div>
              ) : messages.length > 0 ? (
                <>
                  {messages.map((msg: any) => {
                    const isOwn = msg.senderId === user?.id;
                    return (
                      <div key={msg.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[70%] ${isOwn ? 'order-2' : ''}`}>
                          <div className={`px-4 py-2 rounded-2xl ${
                            isOwn 
                              ? 'bg-primary-600 text-white rounded-br-md' 
                              : 'bg-white text-secondary-900 rounded-bl-md'
                          }`}>
                            <p>{msg.content}</p>
                          </div>
                          <div className={`flex items-center gap-1 mt-1 text-xs text-secondary-400 ${
                            isOwn ? 'justify-end' : ''
                          }`}>
                            <span>
                              {new Date(msg.createdAt).toLocaleTimeString('en-IN', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                            {isOwn && (
                              msg.read ? <CheckCheck size={14} className="text-primary-500" /> : <Check size={14} />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {isTyping && (
                    <div className="flex items-center gap-2 text-secondary-500 text-sm">
                      <span className="flex gap-1">
                        <span className="w-2 h-2 bg-secondary-400 rounded-full animate-bounce"></span>
                        <span className="w-2 h-2 bg-secondary-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></span>
                        <span className="w-2 h-2 bg-secondary-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                      </span>
                      typing...
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-4xl mb-2">💬</div>
                    <p className="text-secondary-500">Start a conversation</p>
                  </div>
                </div>
              )}
            </div>

            {/* Message Input */}
            <form onSubmit={handleSendMessage} className="bg-white p-4 border-t">
              <div className="flex items-center gap-2">
                <button type="button" className="p-2 hover:bg-secondary-100 rounded-lg text-secondary-600">
                  <Paperclip size={20} />
                </button>
                <input
                  type="text"
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    handleTyping();
                  }}
                  placeholder="Type a message..."
                  className="flex-1 input"
                />
                <button 
                  type="submit"
                  disabled={!message.trim() || sendMessageMutation.isPending}
                  className="p-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
                >
                  <Send size={20} />
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="flex-1 hidden md:flex items-center justify-center bg-secondary-50">
            <div className="text-center">
              <div className="text-6xl mb-4">💬</div>
              <h3 className="text-xl font-medium text-secondary-900 mb-2">Select a conversation</h3>
              <p className="text-secondary-500">Choose a chat from the sidebar to start messaging</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
