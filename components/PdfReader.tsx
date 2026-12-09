"use client";

export default function PdfReader(props: any) {
  const url = props.url || props.pdfUrl || props.src || props.fileUrl || "";
  if (!url) {
    return <p style={{padding: 20}}>PDF ka link nahi mila.</p>;
  }
  return (
    <iframe
      src={url}
      style={{ width: "100%", height: "85vh", border: "none" }}
      title="PDF Reader"
    />
  );
}