import type { Branch } from '../../types'

interface BranchPrintReportProps {
  branches: Branch[]
}

export default function BranchPrintReport({
  branches,
}: BranchPrintReportProps) {
  return (
    <div className="bg-white p-10 text-black">
      {/* TITLE */}
      <h1 className="mb-10 text-center text-3xl font-bold">
        ALL BRANCHES - REPORT
      </h1>

      {/* TOTAL */}
      <div className="mb-6 text-lg font-bold">
        Total Branches: {branches.length}
      </div>

      {/* BRANCHES */}
      {branches.map((branch, index) => (
        <div
          key={branch.id}
          className="mb-10 break-inside-avoid"
        >
          {/* BRANCH TITLE */}
          <h2 className="mb-4 text-xl font-normal">
            Branch {index + 1}: {branch.bankName}
          </h2>

          {/* DETAILS TABLE */}
          <table className="w-full border-collapse">
            <tbody>
              <tr>
                <td className="w-[30%] border border-gray-300 bg-slate-700 px-4 py-3 text-center font-bold text-white">
                  BRANCH ID
                </td>

                <td className="border border-gray-300 px-4 py-3">
                  {branch.branchId}
                </td>
              </tr>

              <tr>
                <td className="border border-gray-300 bg-slate-700 px-4 py-3 text-center font-bold text-white">
                  BRANCH TYPE
                </td>

                <td className="border border-gray-300 px-4 py-3">
                  {branch.type}
                </td>
              </tr>

              <tr>
                <td className="border border-gray-300 bg-slate-700 px-4 py-3 text-center font-bold text-white">
                  BANK NAME
                </td>

                <td className="border border-gray-300 px-4 py-3">
                  {branch.bankName}
                </td>
              </tr>

              <tr>
                <td className="border border-gray-300 bg-slate-700 px-4 py-3 text-center font-bold text-white">
                  IFSC CODE
                </td>

                <td className="border border-gray-300 px-4 py-3">
                  {branch.ifscCode}
                </td>
              </tr>

              <tr>
                <td className="border border-gray-300 bg-slate-700 px-4 py-3 text-center font-bold text-white">
                  LOCATION
                </td>

                <td className="border border-gray-300 px-4 py-3">
                  {branch.location}
                </td>
              </tr>

              <tr>
                <td className="border border-gray-300 bg-slate-700 px-4 py-3 text-center font-bold text-white">
                  OPERATING HOURS
                </td>

                <td className="border border-gray-300 px-4 py-3">
                  {branch.operatingHours}
                </td>
              </tr>

              <tr>
                <td className="border border-gray-300 bg-slate-700 px-4 py-3 text-center font-bold text-white">
                  DATE OPENED
                </td>

                <td className="border border-gray-300 px-4 py-3">
                  {branch.dateOpened}
                </td>
              </tr>

              <tr>
                <td className="border border-gray-300 bg-slate-700 px-4 py-3 text-center font-bold text-white">
                  MANAGER NAME
                </td>

                <td className="border border-gray-300 px-4 py-3">
                  {branch.managerName}
                </td>
              </tr>

              <tr>
                <td className="border border-gray-300 bg-slate-700 px-4 py-3 text-center font-bold text-white">
                  MANAGER EMAIL
                </td>

                <td className="border border-gray-300 px-4 py-3">
                  {branch.managerEmail}
                </td>
              </tr>

              <tr>
                <td className="border border-gray-300 bg-slate-700 px-4 py-3 text-center font-bold text-white">
                  MANAGER CONTACT
                </td>

                <td className="border border-gray-300 px-4 py-3">
                  {branch.contactNumber}
                </td>
              </tr>

              <tr>
                <td className="border border-gray-300 bg-slate-700 px-4 py-3 text-center font-bold text-white">
                  BRANCH CONTACT
                </td>

                <td className="border border-gray-300 px-4 py-3">
                  {branch.branchContact}
                </td>
              </tr>

              <tr>
                <td className="border border-gray-300 bg-slate-700 px-4 py-3 text-center font-bold text-white">
                  BRANCH EMAIL
                </td>

                <td className="border border-gray-300 px-4 py-3">
                  {branch.branchEmail}
                </td>
              </tr>

              <tr>
                <td className="border border-gray-300 bg-slate-700 px-4 py-3 text-center font-bold text-white">
                  STATUS
                </td>

                <td className="border border-gray-300 px-4 py-3">
                  {branch.status}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      ))}
    </div>
  )
}