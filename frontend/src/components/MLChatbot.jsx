import React, { useState, useRef, useEffect } from 'react';
import './MLChatbot.css';

const MLChatbot = () => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'bot',
      text: 'Hi! I\'m MonsterVision Assistant. Ask me about coaches!',
      timestamp: new Date(),
    },
  ]);
  
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const addMessage = (type, text) => {
    setMessages((prev) => [...prev, { id: Date.now(), type, text, timestamp: new Date() }]);
  };

  const handleSend = () => {
    if (!inputValue.trim()) return;
    addMessage('user', inputValue);
    const msg = inputValue.toLowerCase();
    setInputValue('');
    setIsLoading(true);
    
    setTimeout(() => {
      if (msg.includes('coach')) {
        addMessage('bot', 'Great! I can help you find a coach. Tell me your age?');
      } else {
        addMessage('bot', 'Ask me about coaches, sessions, or pricing!');
      }
      setIsLoading(false);
    }, 500);
  };

  return (
    <div className="ml-chatbot-container">
      <div className="chatbot-header">
        <h3>🤖 Assistant</h3>
      </div>
      <div className="chatbot-messages">
        {messages.map((msg) => (
          <div key={msg.id} className={`message message-${msg.type}`}>
            <div className="message-content"><p>{msg.text}</p></div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      <div className="chatbot-input">
        <input value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleSend()} placeholder="Ask..." disabled={isLoading} />
        <button onClick={handleSend} disabled={isLoading || !inputValue.trim()}>Send</button>
      </div>
    </div>
  );
};

export default MLChatbot;
