import React, { useMemo } from 'react';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import useStore from '../../store/useStore';
import SortableBlock from './SortableBlock';

const Editor = () => {
    const { blocks, reorderBlocks } = useStore();

    // Sort blocks by their 'order' property for safety, though they should come sorted from API
    const sortedBlocks = useMemo(() => [...blocks].sort((a, b) => a.order - b.order), [blocks]);

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8, // Avoid accidental drags when clicking
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragEnd = (event) => {
        const { active, over } = event;

        if (active.id !== over.id) {
            const oldIndex = sortedBlocks.findIndex((b) => b._id === active.id);
            const newIndex = sortedBlocks.findIndex((b) => b._id === over.id);

            const newBlocks = arrayMove(sortedBlocks, oldIndex, newIndex);
            reorderBlocks(newBlocks);
        }
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
            modifiers={[restrictToVerticalAxis]}
        >
            <SortableContext
                items={sortedBlocks.map((b) => b._id)}
                strategy={verticalListSortingStrategy}
            >
                <div className="space-y-1">
                    {sortedBlocks.map((block) => (
                        <SortableBlock key={block._id} block={block} />
                    ))}
                </div>
            </SortableContext>
        </DndContext>
    );
};

export default Editor;
