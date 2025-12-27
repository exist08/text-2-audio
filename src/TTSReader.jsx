import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Download, Trash2, Plus, BookOpen, Settings } from 'lucide-react';

export default function TTSReader() {
    const [articles, setArticles] = useState([]);
    const [currentArticle, setCurrentArticle] = useState(null);
    const [newTitle, setNewTitle] = useState('');
    const [newContent, setNewContent] = useState('');
    const [isPlaying, setIsPlaying] = useState(false);
    const [speed, setSpeed] = useState(1.0);
    const [voice, setVoice] = useState(null);
    const [voices, setVoices] = useState([]);
    const [showAddForm, setShowAddForm] = useState(false);
    const [progress, setProgress] = useState(0);
    const [isGenerating, setIsGenerating] = useState(false);

    const utteranceRef = useRef(null);
    const synthRef = useRef(window.speechSynthesis);
    const audioContextRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);

    useEffect(() => {
        const loadVoices = () => {
            const availableVoices = synthRef.current.getVoices();
            setVoices(availableVoices);
            if (availableVoices.length > 0 && !voice) {
                setVoice(availableVoices[0]);
            }
        };

        loadVoices();
        synthRef.current.addEventListener('voiceschanged', loadVoices);

        return () => {
            synthRef.current.cancel();
        };
    }, []);

    const addArticle = () => {
        if (!newTitle.trim() || !newContent.trim()) return;

        const article = {
            id: Date.now(),
            title: newTitle,
            content: newContent,
            dateAdded: new Date().toLocaleDateString(),
            duration: Math.ceil(newContent.split(' ').length / 150) // Estimate reading time
        };

        setArticles([article, ...articles]);
        setNewTitle('');
        setNewContent('');
        setShowAddForm(false);
    };

    const deleteArticle = (id) => {
        setArticles(articles.filter(a => a.id !== id));
        if (currentArticle?.id === id) {
            stopSpeaking();
            setCurrentArticle(null);
        }
    };

    const selectArticle = (article) => {
        stopSpeaking();
        setCurrentArticle(article);
        setProgress(0);
    };

    const speak = () => {
        if (!currentArticle) return;

        if (isPlaying) {
            synthRef.current.pause();
            setIsPlaying(false);
            return;
        }

        if (synthRef.current.paused && utteranceRef.current) {
            synthRef.current.resume();
            setIsPlaying(true);
            return;
        }

        const utterance = new SpeechSynthesisUtterance(currentArticle.content);
        utterance.voice = voice;
        utterance.rate = speed;
        utterance.pitch = 1.0;

        utterance.onend = () => {
            setIsPlaying(false);
            setProgress(100);
        };

        utterance.onboundary = (event) => {
            const progressPercent = (event.charIndex / currentArticle.content.length) * 100;
            setProgress(progressPercent);
        };

        utteranceRef.current = utterance;
        synthRef.current.speak(utterance);
        setIsPlaying(true);
    };

    const stopSpeaking = () => {
        synthRef.current.cancel();
        setIsPlaying(false);
        setProgress(0);
        utteranceRef.current = null;
    };

    const downloadAudio = async () => {
        if (!currentArticle) return;

        setIsGenerating(true);

        try {
            // Create audio context and destination
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const destination = audioContext.createMediaStreamDestination();

            // Create media recorder
            const mediaRecorder = new MediaRecorder(destination.stream);
            const chunks = [];

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    chunks.push(e.data);
                }
            };

            mediaRecorder.onstop = () => {
                const blob = new Blob(chunks, { type: 'audio/webm' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${currentArticle.title.replace(/[^a-z0-9]/gi, '_')}.webm`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                setIsGenerating(false);
            };

            // Start recording
            mediaRecorder.start();

            // Create and configure utterance
            const utterance = new SpeechSynthesisUtterance(currentArticle.content);
            utterance.voice = voice;
            utterance.rate = speed;
            utterance.pitch = 1.0;

            utterance.onend = () => {
                setTimeout(() => {
                    mediaRecorder.stop();
                    audioContext.close();
                }, 500);
            };

            // Speak
            synthRef.current.speak(utterance);

        } catch (error) {
            console.error('Error generating audio:', error);
            alert('Audio generation failed. This feature works best in Chrome/Edge browsers.');
            setIsGenerating(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-6">
            <div className="max-w-7xl mx-auto">
                <header className="mb-8">
                    <h1 className="text-4xl font-bold text-gray-800 flex items-center gap-3">
                        <BookOpen className="text-purple-600" />
                        Text-to-Speech Reader
                    </h1>
                    <p className="text-gray-600 mt-2">Convert articles to natural audio</p>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Reading List */}
                    <div className="lg:col-span-1 bg-white rounded-xl shadow-lg p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-xl font-semibold text-gray-800">Reading List</h2>
                            <button
                                onClick={() => setShowAddForm(!showAddForm)}
                                className="p-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
                            >
                                <Plus size={20} />
                            </button>
                        </div>

                        {showAddForm && (
                            <div className="mb-4 p-4 bg-purple-50 rounded-lg">
                                <input
                                    type="text"
                                    placeholder="Article Title"
                                    value={newTitle}
                                    onChange={(e) => setNewTitle(e.target.value)}
                                    className="w-full p-2 mb-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                                />
                                <textarea
                                    placeholder="Paste article content here..."
                                    value={newContent}
                                    onChange={(e) => setNewContent(e.target.value)}
                                    rows={4}
                                    className="w-full p-2 mb-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                                />
                                <div className="flex gap-2">
                                    <button
                                        onClick={addArticle}
                                        className="flex-1 bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 transition"
                                    >
                                        Add Article
                                    </button>
                                    <button
                                        onClick={() => setShowAddForm(false)}
                                        className="px-4 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        )}

                        <div className="space-y-2 max-h-96 overflow-y-auto">
                            {articles.length === 0 ? (
                                <p className="text-gray-500 text-center py-8">No articles yet. Add one to get started!</p>
                            ) : (
                                articles.map((article) => (
                                    <div
                                        key={article.id}
                                        className={`p-3 rounded-lg border-2 cursor-pointer transition ${currentArticle?.id === article.id
                                                ? 'border-purple-600 bg-purple-50'
                                                : 'border-gray-200 hover:border-purple-300'
                                            }`}
                                        onClick={() => selectArticle(article)}
                                    >
                                        <div className="flex items-start justify-between">
                                            <div className="flex-1">
                                                <h3 className="font-semibold text-gray-800 truncate">{article.title}</h3>
                                                <p className="text-sm text-gray-500">
                                                    {article.dateAdded} • ~{article.duration} min
                                                </p>
                                            </div>
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    deleteArticle(article.id);
                                                }}
                                                className="text-red-500 hover:text-red-700 transition"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Reader Panel */}
                    <div className="lg:col-span-2 bg-white rounded-xl shadow-lg p-6">
                        {currentArticle ? (
                            <>
                                <h2 className="text-2xl font-bold text-gray-800 mb-4">{currentArticle.title}</h2>

                                <div className="mb-6 p-4 bg-gray-50 rounded-lg max-h-64 overflow-y-auto">
                                    <p className="text-gray-700 whitespace-pre-wrap">{currentArticle.content}</p>
                                </div>

                                {/* Progress Bar */}
                                <div className="mb-6">
                                    <div className="w-full bg-gray-200 rounded-full h-2">
                                        <div
                                            className="bg-purple-600 h-2 rounded-full transition-all duration-300"
                                            style={{ width: `${progress}%` }}
                                        />
                                    </div>
                                    <p className="text-sm text-gray-600 mt-1">{Math.round(progress)}% completed</p>
                                </div>

                                {/* Controls */}
                                <div className="space-y-4">
                                    <div className="flex gap-4">
                                        <button
                                            onClick={speak}
                                            className="flex-1 flex items-center justify-center gap-2 bg-purple-600 text-white py-3 rounded-lg hover:bg-purple-700 transition font-semibold"
                                        >
                                            {isPlaying ? <Pause size={20} /> : <Play size={20} />}
                                            {isPlaying ? 'Pause' : 'Play'}
                                        </button>
                                        <button
                                            onClick={stopSpeaking}
                                            className="px-6 bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300 transition font-semibold"
                                        >
                                            Stop
                                        </button>
                                        <button
                                            onClick={downloadAudio}
                                            disabled={isGenerating}
                                            className={`px-6 py-3 rounded-lg transition flex items-center gap-2 ${isGenerating
                                                    ? 'bg-gray-400 cursor-not-allowed text-white'
                                                    : 'bg-blue-600 text-white hover:bg-blue-700'
                                                }`}
                                        >
                                            <Download size={20} />
                                            {isGenerating ? 'Generating...' : 'Download'}
                                        </button>
                                    </div>

                                    {/* Settings */}
                                    <div className="p-4 bg-gray-50 rounded-lg space-y-4">
                                        <div className="flex items-center gap-2 text-gray-700">
                                            <Settings size={20} />
                                            <span className="font-semibold">Settings</span>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Speed: {speed.toFixed(1)}x
                                            </label>
                                            <input
                                                type="range"
                                                min="0.5"
                                                max="2.0"
                                                step="0.1"
                                                value={speed}
                                                onChange={(e) => setSpeed(parseFloat(e.target.value))}
                                                className="w-full"
                                            />
                                            <div className="flex justify-between text-xs text-gray-500 mt-1">
                                                <span>0.5x</span>
                                                <span>1.0x</span>
                                                <span>2.0x</span>
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Voice
                                            </label>
                                            <select
                                                value={voice?.name || ''}
                                                onChange={(e) => setVoice(voices.find(v => v.name === e.target.value))}
                                                className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                                            >
                                                {voices.map((v) => (
                                                    <option key={v.name} value={v.name}>
                                                        {v.name} ({v.lang})
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full text-gray-400 py-20">
                                <BookOpen size={64} className="mb-4" />
                                <p className="text-xl">Select an article to start reading</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-800">
                        <strong>Download Feature:</strong> Click "Download" to generate and save the audio as a WebM file.
                        The app will speak the entire article and capture it. For MP3 format and offline processing, use a backend with Coqui TTS.
                    </p>
                </div>
            </div>
        </div>
    );
}