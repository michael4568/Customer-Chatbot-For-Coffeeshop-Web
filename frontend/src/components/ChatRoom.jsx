import React, { useState, useRef, useEffect } from 'react';
import { Bot, X, Send } from 'lucide-react';
import { connectWebSocket, disconnectWebSocket, sendChatMessage } from '../services/chatService';
import { useCart } from './CartContext';

export default function ChatRoom() {
  const { addToCart, emptyCart } = useCart();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Connect WebSocket when chat opens
  useEffect(() => {
    if (isOpen && !wsConnected) {
      connectWebSocket((response) => {
        setIsTyping(false);

        if (response && response.response) {
          const botMessage = response.response;

          setMessages(prev => [...prev, botMessage]);

          // Sync cart from chatbot orders
          if (botMessage.memory && botMessage.memory.order) {
            emptyCart();
            botMessage.memory.order.forEach((item) => {
              addToCart(item.item, item.quantity || item.quanitity || 1);
            });
          }
        }
      });
      setWsConnected(true);
    }

    return () => {
      // Don't disconnect on every close, only on unmount
    };
  }, [isOpen]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnectWebSocket();
    };
  }, []);

  async function handleSend() {
    const text = inputText.trim();
    if (!text) return;

    const userMessage = { role: 'user', content: text };
    const allMessages = [...messages, userMessage];

    setMessages(allMessages);
    setInputText('');
    setIsTyping(true);

    try {
      await sendChatMessage(allMessages);
    } catch (err) {
      console.error('Failed to send message:', err);
      setIsTyping(false);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        memory: { agent: 'error' },
      }]);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <>
      {/* Floating Action Button */}
      <button
        className="chat-fab"
        onClick={() => {
          setIsOpen(!isOpen);
          setTimeout(() => inputRef.current?.focus(), 300);
        }}
        id="chat-fab"
        aria-label="Open chat"
      >
        {isOpen ? <X size={24} /> : <Bot size={26} />}
        {!isOpen && messages.length === 0 && <div className="chat-fab-badge" />}
      </button>

      {/* Chat Panel */}
      {isOpen && (
        <div className="chat-panel" id="chat-panel">
          {/* Header */}
          <div className="chat-header">
            <div className="chat-header-info">
              <div className="chat-header-avatar">
                <Bot size={20} />
              </div>
              <div>
                <div className="chat-header-title">Merry's Way Assistant</div>
                <div className="chat-header-status">
                  {isTyping ? 'Typing...' : 'Online'}
                </div>
              </div>
            </div>
            <button className="chat-close" onClick={() => setIsOpen(false)}>
              <X size={20} />
            </button>
          </div>

          {/* Messages */}
          <div className="chat-messages" id="chat-messages">
            {messages.length === 0 && (
              <div className="chat-message bot">
                <div className="chat-bubble">
                  👋 Hi there! Welcome to Merry's Way Coffee Shop. How can I help you today?
                  I can help you with orders, menu details, and recommendations!
                </div>
              </div>
            )}

            {messages.map((msg, index) => (
              <div
                key={index}
                className={`chat-message ${msg.role === 'user' ? 'user' : 'bot'}`}
              >
                <div className="chat-bubble">{msg.content}</div>
              </div>
            ))}

            {isTyping && (
              <div className="typing-indicator">
                <div className="typing-dot" />
                <div className="typing-dot" />
                <div className="typing-dot" />
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="chat-input-area">
            <input
              ref={inputRef}
              type="text"
              className="chat-input"
              placeholder="Type a message..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              id="chat-input"
            />
            <button
              className="chat-send-btn"
              onClick={handleSend}
              disabled={!inputText.trim() || isTyping}
              id="chat-send-btn"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
