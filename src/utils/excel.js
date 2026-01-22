import * as XLSX from 'xlsx';

export const exportToExcel = (data, filename = 'export', sheetName = 'Sheet1') => {
    try {
        // Create worksheet
        const worksheet = XLSX.utils.json_to_sheet(data);

        // Create workbook
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

        // Generate filename with timestamp
        const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
        const fullFilename = `${filename}_${timestamp}.xlsx`;

        // Write and download file
        XLSX.writeFile(workbook, fullFilename);

        return { success: true, filename: fullFilename };
    } catch (error) {
        console.error('Error exporting to Excel:', error);
        return { success: false, error: error.message };
    }
};

export const parseExcelFile = (file) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });

                // Get first sheet
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];

                // Convert to JSON
                const jsonData = XLSX.utils.sheet_to_json(worksheet);

                resolve({
                    success: true,
                    data: jsonData,
                    sheetName
                });
            } catch (error) {
                reject({
                    success: false,
                    error: error.message
                });
            }
        };

        reader.onerror = () => {
            reject({
                success: false,
                error: 'Failed to read file'
            });
        };

        reader.readAsArrayBuffer(file);
    });
};
