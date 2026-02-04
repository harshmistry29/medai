import React, { useRef, useEffect, useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Plus, CheckCircle2, Circle } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import useStore from '../../store/useStore';

const SortableBlock = ({ block }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id: block._id });

    const { updateBlock, addBlock, deleteBlock, blocks } = useStore();
    const contentRef = useRef(null);
    const [showSlashMenu, setShowSlashMenu] = useState(false);

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        marginLeft: `${block.indent * 24}px`,
        opacity: isDragging ? 0.5 : 1,
    };

    // Keep ref in sync with content
    useEffect(() => {
        if (contentRef.current && contentRef.current.innerText !== block.content) {
            contentRef.current.innerText = block.content;
        }
    }, [block.content]);

    const handleKeyDown = async (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            // Create new block after this one
            const newIndex = blocks.findIndex(b => b._id === block._id) + 1;
            await addBlock({
                content: '',
                type: 'text',
                date: block.date,
                indent: block.indent,
                order: newIndex
            });
            // Focus logic would go here
        }

        if (e.key === 'Tab') {
            e.preventDefault();
            const newIndent = e.shiftKey ? Math.max(0, block.indent - 1) : block.indent + 1;
            if (newIndent !== block.indent) {
                updateBlock(block._id, { indent: newIndent });
            }
        }

        if (e.key === 'Backspace' && block.content === '' && blocks.length > 1) {
            e.preventDefault();
            deleteBlock(block._id);
        }

        if (e.key === '/') {
            setShowSlashMenu(true);
        } else {
            setShowSlashMenu(false);
        }
    };

    const handleInput = (e) => {
        const newContent = e.target.innerText;
        // Check for slash commands immediately
        if (newContent.endsWith('/h1')) {
            updateBlock(block._id, { type: 'h1', content: newContent.replace('/h1', '') });
            e.target.innerText = newContent.replace('/h1', '');
            return;
        }
        if (newContent.endsWith('/h2')) {
            updateBlock(block._id, { type: 'h2', content: newContent.replace('/h2', '') });
            e.target.innerText = newContent.replace('/h2', '');
            return;
        }
        if (newContent.endsWith('/todo')) {
            updateBlock(block._id, { type: 'checkbox', status: 'todo', content: newContent.replace('/todo', '') });
            e.target.innerText = newContent.replace('/todo', '');
            return;
        }
        if (newContent.endsWith('/bullet')) {
            updateBlock(block._id, { type: 'bullet', content: newContent.replace('/bullet', '') });
            e.target.innerText = newContent.replace('/bullet', '');
            return;
        }

        // debounce content updates in a real app, for now just update
        updateBlock(block._id, { content: newContent });
    };

    const toggleStatus = () => {
        if (block.type === 'checkbox') {
            const nextStatus = block.status === 'todo' ? 'done' : 'todo';
            updateBlock(block._id, { status: nextStatus });
        }
    };

    const getBlockStyle = () => {
        switch (block.type) {
            case 'h1': return 'text-2xl font-bold mt-4 mb-2';
            case 'h2': return 'text-xl font-semibold mt-3 mb-1';
            case 'bullet': return 'relative before:content-["•"] before:absolute before:-left-4';
            case 'checkbox': return 'flex items-center space-x-2';
            default: return 'text-base';
        }
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className="group relative flex items-start py-0.5 orbit-block"
        >
            {/* Drag Handle */}
            <div
                {...attributes}
                {...listeners}
                className="drag-handle p-1 mt-1 text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing rounded"
            >
                <GripVertical size={16} />
            </div>

            {/* Block Content Container */}
            <div className={twMerge("flex-1 px-1", getBlockStyle())}>
                <div className="flex items-start">
                    {block.type === 'checkbox' && (
                        <button
                            onClick={toggleStatus}
                            className={clsx(
                                "mt-1 mr-2 transition-colors",
                                block.status === 'done' ? "text-indigo-500" : "text-slate-300 hover:text-slate-400"
                            )}
                        >
                            {block.status === 'done' ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                        </button>
                    )}

                    <div
                        ref={contentRef}
                        contentEditable
                        onInput={handleInput}
                        onKeyDown={handleKeyDown}
                        className={clsx(
                            "flex-1 outline-none min-h-[1.5em] transition-all duration-200",
                            block.status === 'done' && "text-slate-400 line-through"
                        )}
                        placeholder={block.content === '' ? "Type something or '/' for commands..." : ""}
                    />
                </div>
            </div>
        </div>
    );
};

export default SortableBlock;
