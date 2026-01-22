import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { ArrowLeft, Send, Paperclip, Check, CheckCheck, Clock, User, Users, Mail, Tag, AlertCircle, Lock } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';

const TicketChat = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [ticket, setTicket] = useState(null);
    const [loading, setLoading] = useState(true);
    const [replying, setReplying] = useState(false);
    const [message, setMessage] = useState('');
    const [files, setFiles] = useState([]);
    const [autoRefresh, setAutoRefresh] = useState(true);
    const messagesEndRef = useRef(null);
    const MAX_FILES = 6;

    useEffect(() => {
        loadTicket();
        const interval = setInterval(() => {
            if (autoRefresh) {
                loadTicket(false); // Silent refresh
            }
        }, 5000); // Refresh every 5 seconds

        return () => clearInterval(interval);
    }, [id, autoRefresh]);

    useEffect(() => {
        scrollToBottom();
    }, [ticket?.history]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const loadTicket = async (showLoading = true) => {
        if (showLoading) setLoading(true);
        try {
            // Try chat endpoint first (includes full history and marks as read)
            try {
                const response = await api.get(`/tickets/${id}/chat`);
                setTicket(response.data?.data);
            } catch (chatError) {
                // Fallback to regular ticket endpoint
                const response = await api.get(`/tickets/${id}`);
                setTicket(response.data?.data);
            }
        } catch (error) {
            console.error('Error loading ticket:', error);
            if (showLoading) {
                toast.error('Failed to load ticket');
            }
        } finally {
            if (showLoading) setLoading(false);
        }
    };

    const onDrop = (acceptedFiles) => {
        if (files.length + acceptedFiles.length > MAX_FILES) {
            toast.error(`You can only upload a maximum of ${MAX_FILES} files.`);
            return;
        }
        setFiles(prev => [...prev, ...acceptedFiles]);
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'image/*': ['.png', '.jpg', '.jpeg', '.gif'],
            'application/pdf': ['.pdf'],
            'application/msword': ['.doc'],
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
        },
        maxFiles: MAX_FILES,
        noClick: true
    });

    const removeFile = (index) => {
        setFiles(prev => prev.filter((_, i) => i !== index));
    };

    const handleReply = async (e) => {
        e.preventDefault();
        
        if (!message.trim() && files.length === 0) {
            toast.error('Please enter a message or attach files');
            return;
        }

        if (ticket.status === 'NEW') {
            toast.error('Chat is disabled. Please change the ticket status to "IN PROGRESS" to enable chat functionality.');
            return;
        }

        if (ticket.status === 'SOLVED' || ticket.status === 'CLOSED' || ticket.status === 'EXPIRED') {
            toast.error('Cannot reply to a completed ticket.');
            return;
        }

        setReplying(true);
        try {
            const formData = new FormData();
            formData.append('ticketId', ticket._id);
            formData.append('message', message);

            files.forEach(file => {
                formData.append('attachments', file);
            });

            await api.post(`/tickets/${ticket._id}/reply`, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            toast.success('Reply sent successfully');
            setMessage('');
            setFiles([]);
            loadTicket();
        } catch (error) {
            console.error('Error sending reply:', error);
            toast.error(error.response?.data?.error || 'Failed to send reply');
        } finally {
            setReplying(false);
        }
    };

    const handleStatusChange = async (newStatus) => {
        try {
            await api.post(`/tickets/${ticket._id}/status`, {
                ticketId: ticket._id,
                status: newStatus
            });
            toast.success('Status updated successfully');
            loadTicket();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to update status');
        }
    };

    const getStatusBadge = (status) => {
        const statusConfig = {
            NEW: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'New' },
            OPEN: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Open' },
            IN_PROGRESS: { bg: 'bg-purple-100', text: 'text-purple-800', label: 'In Progress' },
            ON_PROGRESS: { bg: 'bg-purple-100', text: 'text-purple-800', label: 'On Progress' },
            SOLVED: { bg: 'bg-green-100', text: 'text-green-800', label: 'Solved' },
            CLOSED: { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Closed' },
            EXPIRED: { bg: 'bg-red-100', text: 'text-red-800', label: 'Expired' }
        };
        const config = statusConfig[status] || { bg: 'bg-gray-100', text: 'text-gray-800', label: status };
        return (
            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${config.bg} ${config.text}`}>
                {config.label}
            </span>
        );
    };

    const getPriorityBadge = (priority) => {
        if (!priority) return null;
        const color = priority.color || '#6c757d';
        return (
            <span 
                className="px-2 py-1 text-xs font-semibold rounded-full text-white"
                style={{ backgroundColor: color }}
            >
                {priority.name}
            </span>
        );
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleString();
    };

    const formatTime = (date) => {
        return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const isMyMessage = (actorId) => {
        return String(actorId) === String(user?.id);
    };

    const canReply = () => {
        return ticket && 
               ticket.status !== 'NEW' && 
               ticket.status !== 'SOLVED' && 
               ticket.status !== 'CLOSED' && 
               ticket.status !== 'EXPIRED';
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (!ticket) {
        return (
            <div className="text-center py-8">
                <p className="text-gray-500">Ticket not found</p>
                <button
                    onClick={() => navigate('/Ticket/manage')}
                    className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                    Back to Tickets
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate('/Ticket/manage')}
                        className="p-2 hover:bg-gray-100 rounded-lg"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">{ticket.title}</h1>
                        <p className="text-gray-600 text-sm">Ticket #{ticket._id.toString().slice(-6).toUpperCase()}</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Chat Section */}
                <div className="lg:col-span-2">
                    <div className="bg-white rounded-xl shadow-lg overflow-hidden flex flex-col" style={{ height: 'calc(100vh - 200px)' }}>
                        <div className="p-4 border-b border-gray-200 flex justify-between items-center">
                            <h5 className="font-bold">Conversation</h5>
                            <span className="text-sm text-gray-500">{ticket.history?.length || 0} activities</span>
                        </div>
                        
                        <div className="flex-1 overflow-y-auto p-4 bg-gray-50 space-y-4">
                            {/* Ticket Description as First Message */}
                            <div className="flex">
                                <div className="flex-shrink-0">
                                    <div className="w-10 h-10 bg-blue-500 text-white rounded-full flex items-center justify-center">
                                        {ticket.created_by?.name?.charAt(0) || '?'}
                                    </div>
                                </div>
                                <div className="flex-1 ml-3">
                                    <div className="bg-white p-4 rounded-xl shadow-sm border">
                                        <div className="flex justify-between items-center mb-2">
                                            <strong className="text-gray-900">{ticket.created_by?.name || 'Unknown'}</strong>
                                            <small className="text-gray-500">{formatDate(ticket.created_at)}</small>
                                        </div>
                                        <div className="text-gray-700" dangerouslySetInnerHTML={{ __html: ticket.description }} />
                                        {ticket.attachments && ticket.attachments.length > 0 && (
                                            <div className="mt-3 pt-3 border-t">
                                                <h6 className="text-xs font-semibold text-gray-500 mb-2">Attachments:</h6>
                                                <div className="flex flex-wrap gap-2">
                                                    {ticket.attachments.map((file, idx) => (
                                                        <a
                                                            key={idx}
                                                            href={file}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="px-3 py-1 bg-gray-100 text-gray-700 rounded-lg text-sm border hover:bg-gray-200 flex items-center gap-1"
                                                        >
                                                            <Paperclip size={14} />
                                                            {file.split('/').pop()}
                                                        </a>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* History Messages */}
                            {ticket.history && ticket.history.map((item, idx) => {
                                if (item.action === 'REPLY' || item.action === 'COMMENT') {
                                    const isMine = isMyMessage(item.actor?._id || item.actor);
                                    return (
                                        <div key={idx} className={`flex ${isMine ? 'justify-end' : ''}`}>
                                            {!isMine && (
                                                <div className="flex-shrink-0">
                                                    <div className="w-10 h-10 bg-cyan-500 text-white rounded-full flex items-center justify-center">
                                                        {item.actor?.name?.charAt(0) || '?'}
                                                    </div>
                                                </div>
                                            )}
                                            <div className={`flex-1 ${isMine ? 'mr-3 text-right' : 'ml-3'}`} style={{ maxWidth: '80%' }}>
                                                <div className={`p-3 rounded-xl shadow-sm ${isMine ? 'bg-blue-500 text-white' : 'bg-white border'}`}>
                                                    <div className="flex justify-between items-center mb-1">
                                                        <strong className={isMine ? 'text-white' : 'text-gray-900'}>
                                                            {item.actor?.name || 'Unknown'}
                                                        </strong>
                                                        <small className={isMine ? 'text-blue-100' : 'text-gray-500 ml-2'}>
                                                            {formatTime(item.created_at)}
                                                        </small>
                                                    </div>
                                                    <div className={isMine ? 'text-white' : 'text-gray-700'}>
                                                        {item.note}
                                                    </div>
                                                    {isMine && (
                                                        <div className="text-right mt-1 text-xs opacity-80">
                                                            {item.isRead ? (
                                                                <span className="text-white"><CheckCheck size={12} className="inline mr-1" />Read</span>
                                                            ) : item.isDelivered ? (
                                                                <span className="text-blue-100"><Check size={12} className="inline mr-1" />Delivered</span>
                                                            ) : null}
                                                        </div>
                                                    )}
                                                    {item.attachments && item.attachments.length > 0 && (
                                                        <div className="mt-2 pt-2 border-t border-opacity-20">
                                                            <div className="flex flex-wrap gap-1">
                                                                {item.attachments.map((file, fileIdx) => (
                                                                    file.match(/\.(jpg|jpeg|png|gif)$/i) ? (
                                                                        <a
                                                                            key={fileIdx}
                                                                            href={file}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                            className="block"
                                                                        >
                                                                            <img
                                                                                src={file}
                                                                                alt="Attachment"
                                                                                className="rounded border shadow-sm"
                                                                                style={{ maxWidth: '150px', maxHeight: '150px', objectFit: 'cover' }}
                                                                            />
                                                                        </a>
                                                                    ) : (
                                                                        <a
                                                                            key={fileIdx}
                                                                            href={file}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                            className={`px-2 py-1 rounded text-sm border ${isMine ? 'bg-blue-400 text-white border-blue-300' : 'bg-gray-100 text-gray-700 border-gray-300'}`}
                                                                        >
                                                                            <Paperclip size={12} className="inline mr-1" />
                                                                            {file.split('/').pop()}
                                                                        </a>
                                                                    )
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            {isMine && (
                                                <div className="flex-shrink-0">
                                                    <div className="w-10 h-10 bg-blue-500 text-white rounded-full flex items-center justify-center">
                                                        {item.actor?.name?.charAt(0) || '?'}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                } else if (item.action !== 'CREATED') {
                                    // System activity
                                    return (
                                        <div key={idx} className="text-center my-4">
                                            <span className="px-4 py-2 bg-gray-100 text-gray-600 rounded-full text-sm">
                                                <strong>{item.actor?.name || 'System'}</strong>{' '}
                                                {item.action === 'UPDATED' && item.from_status && item.to_status ? (
                                                    <>updated: Status changed from <strong>{item.from_status}</strong> to <strong>{item.to_status}</strong> at <span className="opacity-75">{formatTime(item.created_at)}</span></>
                                                ) : (
                                                    <>{item.action.toLowerCase().replace('_', ' ')}: {item.note || ''} <span className="opacity-50 ml-1">{formatTime(item.created_at)}</span></>
                                                )}
                                            </span>
                                        </div>
                                    );
                                }
                                return null;
                            })}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Reply Form */}
                        <div className="p-4 border-t border-gray-200 bg-white">
                            {ticket.status === 'NEW' ? (
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-center">
                                    <Lock className="inline mr-2" size={18} />
                                    <strong>Chat is disabled</strong> - Please change the ticket status to "IN PROGRESS" to enable chat functionality.
                                </div>
                            ) : ticket.status === 'EXPIRED' ? (
                                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-center">
                                    <AlertCircle className="inline mr-2" size={18} />
                                    This ticket has expired.
                                </div>
                            ) : ticket.status === 'SOLVED' || ticket.status === 'CLOSED' ? (
                                <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-center">
                                    <Check className="inline mr-2" size={18} />
                                    This ticket is marked as completed.
                                </div>
                            ) : canReply() ? (
                                <form onSubmit={handleReply} {...getRootProps()}>
                                    <input {...getInputProps()} />
                                    <div className="flex items-end gap-2 bg-gray-50 p-2 rounded-xl border">
                                        <label className="cursor-pointer p-1 text-gray-500 hover:text-gray-700">
                                            <Paperclip size={20} />
                                            <input
                                                type="file"
                                                multiple
                                                accept="image/*,.pdf,.doc,.docx"
                                                onChange={(e) => {
                                                    if (e.target.files) {
                                                        onDrop(Array.from(e.target.files));
                                                    }
                                                }}
                                                className="hidden"
                                            />
                                        </label>
                                        <div className="flex-1">
                                            <textarea
                                                className="w-full border-0 bg-transparent focus:ring-0 resize-none"
                                                rows={1}
                                                placeholder="Type your reply here..."
                                                value={message}
                                                onChange={(e) => setMessage(e.target.value)}
                                                required={files.length === 0}
                                            />
                                        </div>
                                        <button
                                            type="submit"
                                            disabled={replying || (!message.trim() && files.length === 0)}
                                            className="w-10 h-10 bg-blue-600 text-white rounded-full flex items-center justify-center hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {replying ? (
                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                            ) : (
                                                <Send size={18} />
                                            )}
                                        </button>
                                    </div>
                                    {files.length > 0 && (
                                        <div className="mt-2 flex flex-wrap gap-2">
                                            {files.map((file, idx) => (
                                                <div key={idx} className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs flex items-center gap-1">
                                                    <Paperclip size={12} />
                                                    {file.name}
                                                    <button
                                                        type="button"
                                                        onClick={() => removeFile(idx)}
                                                        className="ml-1 text-blue-900 hover:text-blue-700"
                                                    >
                                                        ×
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </form>
                            ) : (
                                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-center">
                                    <AlertCircle className="inline mr-2" size={18} />
                                    Chat is not available for this ticket status.
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Ticket Details Sidebar */}
                <div className="lg:col-span-1">
                    <div className="bg-white rounded-xl shadow-lg p-6 space-y-4">
                        <h6 className="text-xs uppercase font-semibold text-gray-500 mb-3">Ticket Details</h6>
                        <h5 className="font-bold text-lg">{ticket.title}</h5>

                        <div>
                            <label className="text-xs text-gray-500 block mb-1">Ticket ID</label>
                            <span className="font-mono font-semibold text-lg">
                                #{ticket._id.toString().slice(-6).toUpperCase()}
                            </span>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs text-gray-500 block mb-1">Status</label>
                                {getStatusBadge(ticket.status)}
                            </div>
                            <div>
                                <label className="text-xs text-gray-500 block mb-1">Priority</label>
                                {getPriorityBadge(ticket.priority) || <span className="text-xs text-gray-500">Not Set</span>}
                            </div>
                        </div>

                        <div>
                            <label className="text-xs text-gray-500 block mb-1">Type</label>
                            <div className="flex items-center mt-1">
                                <Tag size={16} className="text-gray-400 mr-2" />
                                <span>{ticket.type?.name || 'General'}</span>
                            </div>
                        </div>

                        <hr />

                        <div>
                            <label className="text-xs text-gray-500 block mb-2">Assigned To</label>
                            {ticket.assignedTo && ticket.assignedTo.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {ticket.assignedTo.map((emp, idx) => (
                                        <div key={idx} className="flex items-center bg-gray-100 rounded-full px-3 py-1 border">
                                            <div className="w-6 h-6 bg-gray-400 text-white rounded-full flex items-center justify-center text-xs mr-2">
                                                {emp.name?.charAt(0) || '?'}
                                            </div>
                                            <span className="text-sm">{emp.name}</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <span className="text-sm text-gray-400 italic">Unassigned</span>
                            )}
                        </div>

                        <div>
                            <label className="text-xs text-gray-500 block mb-2">CC Users</label>
                            {ticket.ccUsers && ticket.ccUsers.length > 0 ? (
                                <div className="flex flex-wrap gap-1">
                                    {ticket.ccUsers.map((u, idx) => (
                                        <span key={idx} className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs border">
                                            <User size={12} className="inline mr-1" />
                                            {u.name || 'User'}
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <span className="text-sm text-gray-400">No CCs</span>
                            )}
                        </div>

                        {ticket.status !== 'SOLVED' && ticket.status !== 'CLOSED' && ticket.status !== 'EXPIRED' && (
                            <div className="space-y-2 pt-4">
                                {ticket.status !== 'IN_PROGRESS' && ticket.status !== 'ON_PROGRESS' && (
                                    <button
                                        onClick={() => handleStatusChange('IN_PROGRESS')}
                                        className="w-full px-4 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 flex items-center justify-center gap-2"
                                    >
                                        <Clock size={18} />
                                        Set to IN PROGRESS
                                    </button>
                                )}
                                <button
                                    onClick={() => navigate('/Ticket/manage')}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center justify-center gap-2"
                                >
                                    <ArrowLeft size={18} />
                                    Back to List
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TicketChat;
