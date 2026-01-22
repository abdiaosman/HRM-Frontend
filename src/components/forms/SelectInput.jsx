import Select from 'react-select';

const SelectInput = ({
    label,
    value,
    onChange,
    options,
    placeholder = 'Select...',
    required = false,
    error,
    isMulti = false,
    isClearable = true,
    isSearchable = true,
    isDisabled = false
}) => {
    const customStyles = {
        control: (base, state) => ({
            ...base,
            borderColor: error ? '#ef4444' : state.isFocused ? '#3b82f6' : '#d1d5db',
            boxShadow: state.isFocused ? '0 0 0 1px #3b82f6' : 'none',
            '&:hover': {
                borderColor: error ? '#ef4444' : '#3b82f6'
            },
            minHeight: '42px',
            borderRadius: '0.5rem'
        }),
        option: (base, state) => ({
            ...base,
            backgroundColor: state.isSelected
                ? '#3b82f6'
                : state.isFocused
                    ? '#eff6ff'
                    : 'white',
            color: state.isSelected ? 'white' : '#1f2937',
            '&:active': {
                backgroundColor: '#3b82f6'
            }
        }),
        multiValue: (base) => ({
            ...base,
            backgroundColor: '#eff6ff',
            borderRadius: '0.375rem'
        }),
        multiValueLabel: (base) => ({
            ...base,
            color: '#1e40af'
        }),
        multiValueRemove: (base) => ({
            ...base,
            color: '#1e40af',
            '&:hover': {
                backgroundColor: '#3b82f6',
                color: 'white'
            }
        })
    };

    return (
        <div className="w-full">
            {label && (
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                    {label}
                    {required && <span className="text-red-500 ml-1">*</span>}
                </label>
            )}
            <Select
                value={value}
                onChange={onChange}
                options={options}
                placeholder={placeholder}
                isMulti={isMulti}
                isClearable={isClearable}
                isSearchable={isSearchable}
                isDisabled={isDisabled}
                styles={customStyles}
                className="react-select-container"
                classNamePrefix="react-select"
            />
            {error && (
                <p className="mt-1 text-sm text-red-600">{error}</p>
            )}
        </div>
    );
};

export default SelectInput;
