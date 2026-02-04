import React, { useEffect, useState } from 'react';
import { format, addDays, subDays } from 'date-fns';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import useStore from '../store/useStore';
import Editor from '../components/Editor/Editor';

const DailyCanvas = () => {
    const { currentDate, fetchBlocks, blocks, addBlock } = useStore();
    const [date, setDate] = useState(new Date());

    useEffect(() => {
        const dateStr = format(date, 'yyyy-MM-dd');
        fetchBlocks(dateStr);
    }, [date]);

    const handlePrevDay = () => setDate(subDays(date, 1));
    const handleNextDay = () => setDate(addDays(date, 1));
    const handleToday = () => setDate(new Date());

    const addNewBlock = async () => {
        await addBlock({
            content: '',
            type: 'text',
            date: format(date, 'yyyy-MM-dd'),
            order: blocks.length,
            indent: 0
        });
    };

    return (
        <div className="max-w-3xl mx-auto py-12 px-6 min-h-full flex flex-col">
            {/* Header / Date Picker */}
            <header className="flex items-center justify-between mb-12">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">{format(date, 'MMMM d, yyyy')}</h1>
                    <p className="text-slate-500">{format(date, 'EEEE')}</p>
                </div>
                <div className="flex items-center space-x-2">
                    <button onClick={handleToday} className="px-3 py-1 text-sm font-medium text-slate-600 hover:bg-slate-200 rounded-md">Today</button>
                    <button onClick={handlePrevDay} className="p-2 text-slate-600 hover:bg-slate-200 rounded-full transition-colors"><ChevronLeft size={20} /></button>
                    <button onClick={handleNextDay} className="p-2 text-slate-600 hover:bg-slate-200 rounded-full transition-colors"><ChevronRight size={20} /></button>
                </div>
            </header>

            {/* Editor Area */}
            <div className="flex-1 orbit-editor">
                {blocks.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-slate-200 rounded-xl">
                        <p className="text-slate-400 mb-4">No dots for today yet.</p>
                        <button
                            onClick={addNewBlock}
                            className="flex items-center space-x-2 px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 transition-all font-medium"
                        >
                            <Plus size={18} />
                            <span>Add first block</span>
                        </button>
                    </div>
                ) : (
                    <Editor />
                )}
            </div>
        </div>
    );
};

export default DailyCanvas;
