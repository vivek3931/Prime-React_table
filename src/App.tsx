import React, { useEffect, useState, useRef } from "react";
import { DataTable, DataTableSelectionChangeEvent } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { OverlayPanel } from 'primereact/overlaypanel';
import { InputNumber, InputNumberValueChangeEvent, InputNumberChangeEvent } from 'primereact/inputnumber';
import { Button } from 'primereact/button';
import { Paginator, PaginatorPageChangeEvent } from 'primereact/paginator';
import 'primereact/resources/themes/lara-light-blue/theme.css';
import 'primereact/resources/primereact.css';
import 'primeicons/primeicons.css';

interface Artwork {
  id: number;
  title: string;
  place_of_origin: string;
  artist_display: string;
  inscription: string | null;
  date_start: number;
  date_end: number;
}

interface ApiResponse {
  data: Artwork[];
  pagination?: {
    total: number;
    limit: number;
    offset: number;
    total_pages: number;
    current_page: number;
  };
}

const App: React.FC = () => {
  const [data, setData] = useState<Artwork[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [rowCount, setRowCount] = useState<number | null>(null);
  const [isSelecting, setIsSelecting] = useState<boolean>(false);
  const [fetchingPage, setFetchingPage] = useState<number | null>(null);
  const overlayRef = useRef<OverlayPanel>(null);

  useEffect(() => {
    setLoading(true);
    fetch(`https://api.artic.edu/api/v1/artworks?page=${currentPage}`)
      .then((response) => response.json())
      .then((result: ApiResponse) => {
        setData(result.data);
      })
      .catch((error) => console.error("Error fetching data:", error))
      .finally(() => setLoading(false));
  }, [currentPage]);

  const selectedRows = data.filter(row => selectedIds.has(row.id));

  const handleSelectionChange = (e: DataTableSelectionChangeEvent<Artwork[]>) => {
    const newSelectedIds = new Set(selectedIds);
    const selectedRowIds = new Set(e.value.map(row => row.id));
    
    data.forEach(row => {
      if (!selectedRowIds.has(row.id)) {
        newSelectedIds.delete(row.id);
      }
    });
    
    e.value.forEach(row => {
      newSelectedIds.add(row.id);
    });
    
    setSelectedIds(newSelectedIds);
  };

  const handleSelectRows = async (): Promise<void> => {
    if (rowCount && rowCount > 0) {
      setIsSelecting(true);
      overlayRef.current?.hide();
      
      try {
        const newSelectedIds = new Set<number>();
        let rowsCollected = 0;
        let page = 1;
        
        while (rowsCollected < rowCount) {
          setFetchingPage(page);
          const response = await fetch(`https://api.artic.edu/api/v1/artworks?page=${page}`);
          const result: ApiResponse = await response.json();
          
          if (!result.data || result.data.length === 0) {
            break;
          }
          
          const rowsNeeded = rowCount - rowsCollected;
          const rowsToAdd = result.data.slice(0, rowsNeeded);
          
          rowsToAdd.forEach(row => newSelectedIds.add(row.id));
          rowsCollected += rowsToAdd.length;
          
          page++;
        }
        
        setSelectedIds(newSelectedIds);
        
        if (rowsCollected < rowCount) {
          alert(`Selected ${rowsCollected} rows (maximum available)`);
        }
      } catch (error) {
        console.error("Error selecting rows:", error);
        alert("Error selecting rows. Please try again.");
      } finally {
        setIsSelecting(false);
        setFetchingPage(null);
        setRowCount(null);
      }
    }
  };

  const customHeader = (
    <div className="flex items-center gap-2">
      <span></span>
      <button
        onClick={(e: React.MouseEvent<HTMLButtonElement>) => overlayRef.current?.toggle(e)}
        className="bg-transparent border-none cursor-pointer p-1.5 flex items-center text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded transition-all duration-200"
        title="Select multiple rows"
      >
        <i className="pi pi-chevron-down text-sm"></i>
      </button>
      
      <OverlayPanel ref={overlayRef} className="w-[340px]">
        <div className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <i className="pi pi-list text-blue-600 text-lg"></i>
            <label className="block font-semibold text-slate-800 text-base">
              Select Multiple Rows
            </label>
          </div>
          <p className="text-sm text-gray-600 mb-4 leading-relaxed">
            Enter any number of rows to select.
          </p>
          <InputNumber
            value={rowCount}
            onValueChange={(e: InputNumberValueChangeEvent) => setRowCount(e.value ?? null)}
            onChange={(e: InputNumberChangeEvent) => setRowCount(e.value ?? null)}
            placeholder="Enter row count"
            min={1}
            className="w-full mb-4"
            showButtons={false}
          />
          <Button
            label={isSelecting ? "Selecting..." : "Select Rows"}
            icon={isSelecting ? "pi pi-spin pi-spinner" : "pi pi-check"}
            onClick={handleSelectRows}
            disabled={!rowCount || rowCount <= 0 || isSelecting}
            className="w-full"
          />
        </div>
      </OverlayPanel>
    </div>
  );

  const inscriptionBodyTemplate = (rowData: Artwork): JSX.Element => (
    <span 
      title={rowData.inscription || 'N/A'} 
      className="block overflow-hidden text-ellipsis whitespace-nowrap text-gray-700"
    >
      {rowData.inscription || 'N/A'}
    </span>
  );

  return (
    <div className="bg-gradient-to-br from-slate-50 to-slate-100 min-h-screen py-10 px-6 font-sans">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
          {/* Header Section */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-8 py-6">
            <h1 className="text-4xl font-bold text-white mb-2">
              Artworks Gallery
            </h1>
            <p className="text-blue-100 text-sm">
              Explore and manage artworks from the Art Institute of India
            </p>
          </div>

          {/* Content Section */}
          <div className="p-6">
            {selectedIds.size > 0 && (
              <div className="mb-5 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-l-4 border-blue-500 rounded-lg shadow-sm">
                <div className="flex items-center gap-2">
                  <i className="pi pi-check-circle text-blue-600 text-lg"></i>
                  <span className="text-slate-800 font-medium">
                    <strong className="text-blue-700">{selectedIds.size}</strong> row(s) selected
                  </span>
                </div>
              </div>
            )}

            {isSelecting && (
              <div className="mb-5 p-4 bg-gradient-to-r from-amber-50 to-yellow-50 border-l-4 border-amber-500 rounded-lg shadow-sm">
                <div className="flex items-center gap-2">
                  <i className="pi pi-spin pi-spinner text-amber-600 text-lg"></i>
                  <span className="text-amber-800 font-medium">
                    Fetching data for page <strong>{fetchingPage}</strong>...
                  </span>
                </div>
              </div>
            )}

            {loading && !isSelecting && (
              <div className="mb-5 p-4 bg-gradient-to-r from-sky-50 to-blue-50 border-l-4 border-sky-500 rounded-lg shadow-sm">
                <div className="flex items-center gap-2">
                  <i className="pi pi-spin pi-spinner text-sky-600 text-lg"></i>
                  <span className="text-sky-800 font-medium">
                    Fetching data for page <strong>{currentPage}</strong>...
                  </span>
                </div>
              </div>
            )}

            <div className="rounded-lg overflow-hidden border border-slate-200 shadow-sm">
              <DataTable
                value={data}
                loading={loading}
                selection={selectedRows}
                onSelectionChange={handleSelectionChange}
                selectionMode="checkbox"
                stripedRows
                tableStyle={{ minWidth: '50rem' }}
                responsiveLayout="scroll"
                dataKey="id"
              >
                <Column 
                  selectionMode="multiple" 
                  header={customHeader}
                  headerStyle={{ width: '3rem', textAlign: 'center' }} 
                  bodyStyle={{ width: '3rem', textAlign: 'center', overflow: 'visible' }} 
                />
                <Column field="title" header="Title" style={{ width: '20%' }} />
                <Column field="place_of_origin" header="Place of Origin" style={{ width: '15%' }} />
                <Column field="artist_display" header="Artist" style={{ width: '20%' }} />
                <Column 
                  field="inscription" 
                  header="Inscription" 
                  style={{ width: '20%' }}
                  body={inscriptionBodyTemplate}
                />
                <Column field="date_start" header="Date Start" style={{ width: '10%' }} />
                <Column field="date_end" header="Date End" style={{ width: '10%' }} />
              </DataTable>
            </div>

            <div className="mt-6">
              <Paginator
                first={(currentPage - 1) * 12}
                rows={12}
                totalRecords={1000}
                onPageChange={(e: PaginatorPageChangeEvent) => setCurrentPage(e.page + 1)}
                template="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;