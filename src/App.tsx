import { Routes, Route } from "react-router-dom";
import ListPage from "./pages/ListPage";
import AddPage from "./pages/AddPage";
import ViewPage from "./pages/ViewPage";
import EditPage from "./pages/EditPage";

function App() {
  return (
    <Routes>
      <Route path="/" element={<ListPage />} />
      <Route path="/add" element={<AddPage />} />
      <Route path="/view/:id" element={<ViewPage />} />
      <Route path="/edit/:id" element={<EditPage />} />
    </Routes>
  );
}

export default App;
