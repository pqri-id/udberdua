import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import { useRef, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

/**
 * Options: array of { id, name } or { id, name, code }
 * value: selected id (number|null)
 * onChange: (id) => void
 * onAddNew: () => void - open modal to add new option
 */
export default function SearchableSelect({
    label,
    value,
    options = [],
    onChange,
    onAddNew,
    addNewLabel = 'Tambah baru',
    placeholder = 'Cari atau pilih...',
    showCode = false,
    className = '',
    error,
}) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [position, setPosition] = useState({ top: 0, left: 0, width: 200 });
    const wrapperRef = useRef(null);
    const inputRef = useRef(null);

    const getLabel = (opt) =>
        showCode && opt.code ? `${opt.name} (${opt.code})` : opt.name;

    const filtered = options.filter(
        (opt) =>
            opt.name?.toLowerCase().includes(search.toLowerCase()) ||
            (opt.code && opt.code.toLowerCase().includes(search.toLowerCase()))
    );

    const selectedOption = options.find((o) => o.id === value);

    useEffect(() => {
        function handleClickOutside(event) {
            const inWrapper = wrapperRef.current?.contains(event.target);
            const inDropdown = event.target.closest('[data-searchable-dropdown]');
            if (!inWrapper && !inDropdown) setOpen(false);
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (open && inputRef.current) {
            const rect = inputRef.current.getBoundingClientRect();
            setPosition({
                top: rect.bottom + 4,
                left: rect.left,
                width: Math.max(rect.width, 200),
            });
        }
    }, [open]);

    const dropdownList = open && (
        <ul
            data-searchable-dropdown
            className="fixed z-[100] max-h-[min(20rem,70vh)] overflow-y-auto rounded-md border border-gray-200 bg-white py-1 shadow-xl"
            style={{
                top: position.top,
                left: position.left,
                width: position.width,
            }}
        >
            {filtered.length === 0 ? (
                <li className="px-3 py-2 text-sm text-gray-400 dark:text-gray-500">
                    Tidak ada hasil
                </li>
            ) : (
                filtered.map((opt) => (
                    <li
                        key={opt.id}
                        role="option"
                        onClick={() => {
                            onChange(opt.id);
                            setOpen(false);
                            setSearch('');
                        }}
                        className="cursor-pointer px-3 py-2.5 text-sm text-gray-900 hover:bg-indigo-50 hover:text-indigo-900"
                    >
                        {getLabel(opt)}
                    </li>
                ))
            )}
            {onAddNew && (
                <li
                    className="sticky bottom-0 border-t border-gray-200 bg-gray-50 px-3 py-2.5 text-sm font-medium text-indigo-600 hover:bg-indigo-100"
                    role="button"
                    onClick={() => {
                        setOpen(false);
                        onAddNew();
                    }}
                >
                    + {addNewLabel}
                </li>
            )}
        </ul>
    );

    return (
        <div className={className} ref={wrapperRef}>
            {label && <InputLabel value={label} />}
            <div className="relative mt-1">
                <input
                    ref={inputRef}
                    type="text"
                    value={open ? search : (selectedOption ? getLabel(selectedOption) : '')}
                    onChange={(e) => {
                        setSearch(e.target.value);
                        if (!open) setOpen(true);
                    }}
                    onFocus={() => setOpen(true)}
                    placeholder={placeholder}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                />
                <button
                    type="button"
                    onClick={() => setOpen(!open)}
                    className="absolute inset-y-0 right-0 flex items-center pr-2 text-gray-500 dark:text-gray-400 hover:text-gray-600"
                >
                    <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                </button>

                {typeof document !== 'undefined' && createPortal(dropdownList, document.body)}
            </div>
            <InputError message={error} className="mt-1" />
        </div>
    );
}
