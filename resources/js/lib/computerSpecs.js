import api from "./api";

/**
 * Used solely to populate the MAC-address dropdown when assigning an
 * employee to an existing machine. Returns whatever fields your
 * ComputerSpecController@index already provides (expects at least
 * `id` and `mac_address`).
 */
export async function getComputerSpecs() {
    const { data } = await api.get("/api/computer-specs");
    return data;
}