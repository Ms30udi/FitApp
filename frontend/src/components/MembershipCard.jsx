import { useRef } from 'react';
import html2pdf from 'html2pdf.js';

const MembershipCard = ({ client, onClose }) => {
  const cardRef = useRef();

  const downloadPDF = () => {
    const element = cardRef.current;
    const opt = {
      margin: 10,
      filename: `${client.full_name}_membership_card.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { orientation: 'portrait', unit: 'mm', format: 'a6' }, // A6 size (credit card size)
    };

    html2pdf().set(opt).from(element).save();
  };

  const printCard = () => {
    const printWindow = window.open('', '', 'height=400,width=600');
    printWindow.document.write(cardRef.current.outerHTML);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full">
        <div className="p-6 border-b flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-800">Membership Card</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 flex flex-col items-center justify-center">
          {/* Card Preview */}
          <div
            ref={cardRef}
            className="w-80 h-96 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl shadow-2xl p-6 text-white flex flex-col justify-between mb-6"
            style={{
              backgroundImage: `linear-gradient(135deg, #667eea 0%, #764ba2 100%)`,
            }}
          >
            {/* Header */}
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-sm font-bold opacity-90">FitApp</h3>
                <p className="text-xs opacity-75">Membership Card</p>
              </div>
              <div className="text-right">
                <p className="text-xs opacity-75">ID</p>
                <p className="text-sm font-bold">{client.id}</p>
              </div>
            </div>

            {/* Photo */}
            <div className="flex justify-center">
              {client.photo ? (
                <img
                  src={client.photo}
                  alt={client.full_name}
                  className="h-24 w-24 rounded-lg object-cover border-4 border-white shadow-lg"
                />
              ) : (
                <div className="h-24 w-24 rounded-lg bg-white bg-opacity-20 flex items-center justify-center border-4 border-white">
                  <span className="text-3xl font-bold">{client.full_name.charAt(0)}</span>
                </div>
              )}
            </div>

            {/* Member Info */}
            <div className="text-center">
              <h2 className="text-lg font-bold">{client.full_name.toUpperCase()}</h2>
              <p className="text-xs opacity-75 mt-1">{client.sex.toUpperCase()}</p>
              <p className="text-xs opacity-75 mt-1">
                Sport: <span className="font-semibold">{client.sport_type.toUpperCase()}</span>
              </p>
            </div>

            {/* Expiry Date */}
            <div className="border-t border-white border-opacity-30 pt-3">
              <p className="text-xs opacity-75 text-center">MEMBERSHIP VALID UNTIL</p>
              <p className="text-lg font-bold text-center mt-1">
                {new Date(client.membership_end_date).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: '2-digit',
                  day: '2-digit',
                })}
              </p>
              <p className="text-xs opacity-75 text-center mt-2">
                {client.days_remaining > 0 ? `${client.days_remaining} days remaining` : 'EXPIRED'}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="w-full space-y-3">
            <button
              onClick={downloadPDF}
              className="w-full bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 flex items-center justify-center space-x-2"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
              <span>Download PDF</span>
            </button>

            <button
              onClick={printCard}
              className="w-full bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 flex items-center justify-center space-x-2"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              <span>Print Card</span>
            </button>

            <button
              onClick={onClose}
              className="w-full bg-gray-600 text-white px-6 py-3 rounded-lg hover:bg-gray-700"
            >
              Close
            </button>
          </div>
        </div>

        {/* Card Info */}
        <div className="px-6 pb-6 bg-gray-50 text-sm text-gray-600">
          <p className="mb-2">
            <strong>Name:</strong> {client.full_name}
          </p>
          <p className="mb-2">
            <strong>Phone:</strong> {client.phone}
          </p>
          <p className="mb-2">
            <strong>Sport:</strong> {client.sport_type}
          </p>
          <p className="mb-2">
            <strong>Valid Until:</strong> {client.membership_end_date}
          </p>
          <p>
            <strong>Days Remaining:</strong>{' '}
            <span className={client.is_expired ? 'text-red-600 font-bold' : 'text-green-600 font-bold'}>
              {client.is_expired ? 'EXPIRED' : `${client.days_remaining} days`}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default MembershipCard;
