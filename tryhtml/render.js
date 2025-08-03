console.log("Render.html 开始执行");

// window.isRenderMain = true; // 全局状态变量

const renderContainer = document.getElementById("render");
var renderer = new THREE.WebGLRenderer( { antialias: true } );
renderContainer.appendChild(renderer.domElement);

const width = renderContainer.clientWidth;
const height = renderContainer.clientHeight;

var camera = new THREE.PerspectiveCamera( 80, width / height, 0.01, 1000 );
camera.position.z = 120;

var scene = new THREE.Scene();
var geometry = new THREE.BufferGeometry();
var verticeGrid = [];
var colorGrid = [];

var slidingVerticeGrid = [];
var slidingColorGrid = [];

var pointsPerGrid = 100;
var resolution = 1;
let dimX = 11/resolution;
let dimY = 11/resolution;
let dimZ = 11/resolution;

var ROGdata = new Float32Array(dimX*dimY*dimZ*pointsPerGrid*3).fill(1000);
geometry.setAttribute('position', new THREE.BufferAttribute(ROGdata, 3));

var colors = new Float32Array(dimX*dimY*dimZ*pointsPerGrid*3);
const halfLength = Math.floor(dimZ / 2);
geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

// 创建点材质
let transparentValue = 1;
var material = new THREE.PointsMaterial({ vertexColors:true, size:0.01, transparent: true, opacity: transparentValue});

var point = new THREE.Points(geometry, material);
point.frustumCulled = false;
scene.add(point);

// 创建球体几何体
const radius = 1.2;
const widthSegments = 32; // 控制球体的平滑度
const heightSegments = 32; // 球体垂直分段数
const sphereGeometry = new THREE.SphereGeometry(radius, widthSegments, heightSegments);
// 创建材质
var transparentValueSphere = 0;
const material2 = new THREE.MeshBasicMaterial({ color: 0xff0000, transparent: true, opacity: transparentValueSphere });
// 创建球体网格
const sphere = new THREE.Mesh(sphereGeometry, material2);
scene.add(sphere);

sphere.scale.x = 0;
sphere.scale.y = 0;
sphere.scale.z = 0;

const radius2 = 0.2; // 球体半径
const widthSegments2 = 32; // 控制球体的平滑度
const heightSegments2 = 32; // 球体垂直分段数
const sphereGeometry2 = new THREE.SphereGeometry(radius2, widthSegments2, heightSegments2);
// 创建材质
var transparentValueSphere2 = 1;
const material3 = new THREE.MeshBasicMaterial({ color: 0xff0000, transparent: true, opacity: transparentValueSphere2 });
// 创建球体网格
const sphere2 = new THREE.Mesh(sphereGeometry2, material3);
scene.add(sphere2);

var frontierCube = [];
var geometryCube = new THREE.BoxGeometry(0.01, 0.01, 0.01);
var materialCube = new THREE.MeshBasicMaterial({ color: 0x0000ff });

var geometryCube_rcGoal = new THREE.BoxGeometry(0.08, 0.08, 0.08);
var materialCube_rcGoal = new THREE.MeshBasicMaterial({ color: 0x00ff00 });



function normalize(x, s) {
    if (x > Math.floor(s / 2)) {
        return x - (Math.floor(s / 2) + 1);
    } else if (x >= -Math.floor(s / 2) && x <= Math.floor(s / 2)) {
        return x + Math.floor(s / 2);
    } else {
        return x + 3 * Math.floor(s / 2) + 1;
    }
}

function normalizeSliding(x, a, b) {
    const range_val = b - a + 1;
    let y = (x - a) % range_val;
    return (y < 0 ? y + range_val : y) + a;
}



function resizeRendererToDisplaySize() {
    const width = renderContainer.clientWidth;
    const height = renderContainer.clientHeight;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
}

// 初始设定
resizeRendererToDisplaySize();

// 监听 render div 尺寸变化
const resizeObserver = new ResizeObserver(() => {
    resizeRendererToDisplaySize();
});
resizeObserver.observe(renderContainer);

function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
}

animate();

// renderer.setSize( width, height );
// renderer.setAnimationLoop( animate );
// document.body.appendChild( renderer.domElement );

var ROGMapGridOffest = new Array(dimX*dimY*dimZ).fill(0);
var slideCount = [0,0,0];

var beforeSlidingX = 0;
var beforeSlidingY = 0;
var beforeSlidingZ = 0;
var slidingThreshold = 1;

let slideTagX = 0;
let slideTagY = 0;
let slideTagZ = 0;

var local_map_origin_i_ = [0, 0, 0];

var cameraYawBefore = 0;

// 假设点camera的坐标为(x1, y1)，点sphere的坐标为(x2, y2)
function getCCoordinate(x1, y1, x2, y2, angleRadian) {
    angleRadian =  Math.PI - angleRadian;
    // 计算向量ab
    const abX = x2 - x1;
    const abY = y2 - y1;
    // 计算向量ab的长度
    const abLength = Math.sqrt(abX * abX + abY * abY);
    // 因为ab和bc长度相等
    const bcLength = abLength;
    // 计算旋转后的向量bc
    const bcX = bcLength * (Math.cos(angleRadian) * abX / abLength - Math.sin(angleRadian) * abY / abLength);
    const bcY = bcLength * (Math.sin(angleRadian) * abX / abLength + Math.cos(angleRadian) * abY / abLength);
    // 计算点c的坐标
    const x3 = x2 + bcX;
    const y3 = y2 + bcY;
    return [x3, y3];
}

// 计算两个点之间的向量
function getVector(point1, point2) {
    return [point2[0] - point1[0], point2[1] - point1[1], point2[2] - point1[2]];
}

// 计算向量的模长
function getVectorLength(vector) {
    return Math.sqrt(vector[0] * vector[0] + vector[1] * vector[1] + vector[2] * vector[2]);
}

// 归一化向量
function normalizeVector(vector) {
    const length = getVectorLength(vector);
    return length === 0? [0, 0, 0] : [vector[0] / length, vector[1] / length, vector[2] / length];
}

// 计算两个向量的点积
function dotProduct(vector1, vector2) {
    return vector1[0] * vector2[0] + vector1[1] * vector2[1] + vector1[2] * vector2[2];
}

// 计算三维向量的叉积
function crossProduct3D(vector1, vector2) {
    return [
        vector1[1] * vector2[2] - vector1[2] * vector2[1],
        vector1[2] * vector2[0] - vector1[0] * vector2[2],
        vector1[0] * vector2[1] - vector1[1] * vector2[0]
    ];
}

// 计算夹角j（返回带正负的弧度值）
function calculateAngle(pointA, pointB, pointC) {
    const vectorAB = getVector(pointA, pointB);
    const vectorBC = getVector(pointB, pointC);

    console.log("vectors: ", vectorAB, vectorBC);

    const unitAB = normalizeVector(vectorAB);
    const unitBC = normalizeVector(vectorBC);

    const dotResult = dotProduct(unitAB, unitBC);
    const crossResult = crossProduct3D(unitAB, unitBC);

    // 为判断旋转方向，选择参考向量，这里选择z轴为正方向[0, 0, 1]
    const referenceVector = [0, 0, 1];
    const orientation = dotProduct(referenceVector, crossResult);

    // 计算夹角绝对值
    let angle = Math.acos(dotResult);

    // 根据叉积结果确定夹角的正负
    if (orientation > 0) {
        return angle;  // 逆时针旋转，夹角为正
    } else {
        return -angle; // 顺时针旋转，夹角为负
    }
}

function cameraAfterOrbitRotate(pointA, pointC, cameraDistanceY) {
    const vectorCA = getVector(pointC, pointA);
    const unitVectorCA = normalizeVector(vectorCA);
    const offsetVector = unitVectorCA.map(value => value * cameraDistanceY);
    return offsetVector.map((value, index) => value + pointC[index]);
}

function rotatePointAroundZAxisAroundPointB(pointA, pointB, angle, cameraDistanceZ) {
    const [ax, ay, az] = pointA;
    const [bx, by, bz] = pointB;

    const translatedX = ax - bx;
    const translatedY = ay - by;

    const rotatedX = translatedX * Math.cos(angle) - translatedY * Math.sin(angle);
    const rotatedY = translatedX * Math.sin(angle) + translatedY * Math.cos(angle);

    const finalX = rotatedX + bx;
    const finalY = rotatedY + by;

    const finalZ = az;

    const pointC = [finalX, finalY, finalZ];
    return pointC;
}

function getColorByNumber(height, topNum, orangeMax, yellowMax, greenMax) {
    let r, g, b;
    // 确保高度在 0 到 10 之间
    height = Math.min(Math.max(height, 0), topNum);

    if (height <= orangeMax) {
        // 0到1是红色到橙色渐变
        const t = height / orangeMax;
        r = 255;
        g = 128 * t;
        b = 0;
    } else if (height <= yellowMax) {
        // 1到3是橙色到黄色渐变
        const t = (height - orangeMax) / (yellowMax - orangeMax);
        r = 255;
        g = 128 + 127 * t;
        b = 0;
    } else if (height <= greenMax) {
        // 3到6是黄色到绿色渐变
        const t = (height - yellowMax) / (greenMax - yellowMax);
        r = 255 * (1 - t);
        g = 255;
        b = 0;
    } else {
        // 6到10是绿色到蓝色渐变
        const t = (height - greenMax) / (topNum - greenMax);
        r = 0;
        g = 255 * (1 - t);
        b = 255 * t;
    }

    return { r, g, b };
}


var topNum = 10;
var orangeMax = 0.5;
var yellowMax = 2;
var greenMax = 4;
var cameraDistanceY = 3;
var cameraDistanceZ = 0;

camera.position.x = sphere.position.x;
camera.position.y = sphere.position.y-cameraDistanceY;
camera.position.z = sphere.position.z+cameraDistanceZ;

camera.lookAt(sphere.position);

var cameraRotateTriggerPos = [0,0,0];
var cameraRotateTrigger = 0.7;

var cameraRotationAngle = 0;

var shouldRotateCount = 0;

var previousRotationAngle = 0;

var clear_frontier_flag = 0;

const rc_goal_cube = new THREE.Mesh(geometryCube_rcGoal, materialCube_rcGoal);
scene.add(rc_goal_cube);

var previous_rc_goalX = 0;
var previous_rc_goalY = 0;
var previous_rc_goalZ = 0;

var frontier_clear_threshold = 0.15;

var fingerRotate = 0.018;
var hor_finger_rotate_sum = 0
var ver_finger_rotate_sum = 0


var zoomLimit = 0.5;

var hor_rotate = 0

var current_rot_x = camera.rotation.x;

var pointZLimit = 10;

let cameraPos = [camera.position.x, camera.position.y, camera.position.z];
let spherePos = [sphere.position.x, sphere.position.y, sphere.position.z];
let cameraNewPos = rotatePointAroundZAxisAroundPointB(cameraPos, spherePos, -Math.PI/2, cameraDistanceY);
camera.position.x = cameraNewPos[0];
camera.position.y = cameraNewPos[1];
camera.position.z = cameraNewPos[2];
camera.rotation.y = camera.rotation.y - Math.PI/2;

var current_radian_z = camera.rotation.y;

var camera_xR_save = camera.rotation.x;
var camera_yR_save = camera.rotation.y;
var camera_zR_save = camera.rotation.z;

var camera_x_record = camera.position.x;
var camera_y_record = camera.position.y;
var camera_z_record = camera.position.z;

var cameraMove = 0.1;

var distance = camera.position.distanceTo(sphere.position);
var theta = Math.atan2(camera.position.x - sphere.position.x, camera.position.z - sphere.position.z);
var phi = Math.acos((camera.position.y - sphere.position.y) / distance);

var cameraFix = false;

var iteration = 0;

renderContainer.stringtest = function(pcStr){
    // 截取rc_goal
    let rc_goal = pcStr.slice(-21);
    let rc_goalData = rc_goal.split(" ")
    pcStr = pcStr.substring(0, pcStr.length-21);
    let rc_goalX = parseFloat(rc_goalData[0]);
    let rc_goalY = parseFloat(rc_goalData[1]);
    let rc_goalZ = parseFloat(rc_goalData[2]);
    rc_goal_cube.position.set(rc_goalX, rc_goalY, rc_goalZ);

    if(iteration == 0){
        previous_rc_goalX = rc_goalX;
        previous_rc_goalY = rc_goalY;
        previous_rc_goalZ = rc_goalZ;
        iteration = 1;
    }

    
    // 截取frontier
    let frontierData = [];
    if(pcStr[pcStr.length-2] != '/'){
        let abc = 0;
        for(let i = pcStr.length-1; i > 0; i--){
            if (pcStr[i-1] == "/"){
                break;
            }
            abc = abc + 1;

        }
        let frontierLenInt = abc;

        let frontier = pcStr.slice(-frontierLenInt);
        frontierData = frontier.split(" ")
        pcStr = pcStr.substring(0, pcStr.length-frontierLenInt);
        // 去掉"/ "
        pcStr = pcStr.substring(0, pcStr.length-2);
    }
    else{
        // if无frontier
        // 去掉"/ "
        pcStr = pcStr.substring(0, pcStr.length-2);
    }
    
    if (Math.abs(previous_rc_goalX - rc_goalX) > frontier_clear_threshold || Math.abs(previous_rc_goalY - rc_goalY) > frontier_clear_threshold || Math.abs(previous_rc_goalZ - rc_goalZ) > frontier_clear_threshold ){
        if (frontierCube.length != 0){
            for (let i = 0; i < parseInt(frontierCube.length); i++){
                scene.remove(frontierCube[i]);
            }
            frontierCube = [];
        }
        previous_rc_goalX = rc_goalX;
        previous_rc_goalY = rc_goalY;
        previous_rc_goalZ = rc_goalZ;
    }

    if(parseInt(frontierData.length) > 0){
        for (let i = 0; i < parseInt(frontierData.length)-1; i += 3){
            let x = parseFloat(frontierData[i]);
            let y = parseFloat(frontierData[i+1]);
            let z = parseFloat(frontierData[i+2]);

            let cube = new THREE.Mesh(geometryCube, materialCube);
            cube.position.set(x, y, z);
            scene.add(cube);
            frontierCube.push(cube);

            if (parseInt(frontierCube.length) > 1000){
                scene.remove(frontierCube[0]);
                frontierCube.splice(0, 1);
            }
        }
    }
    
    var odom = pcStr.slice(-49);
    var odomData = odom.split(" ");
    var odomX = parseFloat(odomData[0]);
    var odomY = parseFloat(odomData[1]);
    var odomZ = parseFloat(odomData[2]);

    let quaternionX = parseFloat(odomData[3]);
    let quaternionY = parseFloat(odomData[4]);
    let quaternionZ = parseFloat(odomData[5]);
    let quaternionW = parseFloat(odomData[6]);

    let quaternion = new THREE.Quaternion(quaternionX, quaternionY, quaternionZ, quaternionW);
    let euler = new THREE.Euler();
    euler.setFromQuaternion(quaternion, 'ZYX');
    var radianRotationZ = euler.z;
    var radianRotationY = euler.y;
    var radianRotationX = euler.x;

    let cameraPos = [camera.position.x, camera.position.y, camera.position.z];
    let spherePos = [sphere.position.x, sphere.position.y, sphere.position.z];
    let spherePos2 = [sphere2.position.x, sphere2.position.y, sphere2.position.z];
    let rotationAngleChanged = radianRotationZ - previousRotationAngle;

    let cameraXsave = camera.position.x;
    let cameraYsave = camera.position.y;
    let cameraZsave = camera.position.z;

    previousRotationAngle = radianRotationZ;
    let cameraNewPos = rotatePointAroundZAxisAroundPointB(cameraPos, spherePos, rotationAngleChanged, cameraDistanceY);
    if(cameraFix == false){
        camera.position.x = cameraNewPos[0];
        camera.position.y = cameraNewPos[1];
        camera.position.z = cameraNewPos[2];
    }

    let camera_pos_record = [camera_x_record, camera_y_record, camera_z_record];
    let ori_camera_pos = rotatePointAroundZAxisAroundPointB(camera_pos_record, spherePos2, rotationAngleChanged, cameraDistanceY);
    camera_x_record = ori_camera_pos[0];
    camera_y_record = ori_camera_pos[1];
    camera_z_record = ori_camera_pos[2];

    if(cameraFix == false){
        const targetVector = new THREE.Vector3().subVectors(sphere.position, camera.position).normalize();
        camera.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), targetVector);
        const rotationAxis = new THREE.Vector3(0, 0, -1);
        const rotationAngle = Math.PI / 2 - current_radian_z; // 90 度
        // const rotationAngle = rotationAngleChanged;
        const additionalRotation = new THREE.Quaternion().setFromAxisAngle(rotationAxis, rotationAngle);
        camera.quaternion.multiply(additionalRotation);
    }

    camera_yR_save = camera_yR_save + rotationAngleChanged;

    current_rot_x = camera.rotation.x;

    current_radian_z = radianRotationZ;

    // 单指旋转，需要用到更新后的camera.position
    distance = camera.position.distanceTo(sphere.position);
    theta = Math.atan2(camera.position.x - sphere.position.x, camera.position.z - sphere.position.z);
    phi = Math.acos((camera.position.y - sphere.position.y) / distance);


    let shiftDis = [odomX-sphere2.position.x, odomY-sphere2.position.y, odomZ-sphere2.position.z];
    sphere.position.x = sphere.position.x + shiftDis[0];
    sphere.position.y = sphere.position.y + shiftDis[1];
    sphere.position.z = sphere.position.z + shiftDis[2];

    sphere2.position.set(odomX, odomY, odomZ);

    if(cameraFix == false){
        camera.position.x = camera.position.x + shiftDis[0];
        camera.position.y = camera.position.y + shiftDis[1];
        camera.position.z = camera.position.z + shiftDis[2];

    }

    camera_x_record = camera_x_record + shiftDis[0];
    camera_y_record = camera_y_record + shiftDis[1];
    camera_z_record = camera_z_record + shiftDis[2];

    var limit = 0;

    var xLeftBoundry = odomX - Math.floor((dimX*resolution)/2)+limit;
    var xRightBoundry = odomX + Math.floor((dimX*resolution)/2)-limit;

    var yLeftBoundry = odomY - Math.floor((dimY*resolution)/2)+limit;
    var yRightBoundry = odomY + Math.floor((dimY*resolution)/2)-limit;

    var zLeftBoundry = odomZ - Math.floor((dimZ*resolution)/2)+limit;
    var zRightBoundry = odomZ + Math.floor((dimZ*resolution)/2)-limit;

    pcStr = pcStr.substring(0, pcStr.length-50);

    var partOfPC = pcStr.split(" ");

    var half_map_size_i = [Math.floor(dimX/2), Math.floor(dimY/2), Math.floor(dimZ/2)];
    var map_size_i = [dimX, dimY, dimZ];
    var new_origin_i = [Math.floor(odomX/resolution), Math.floor(odomY/resolution), Math.floor(odomZ/resolution)];
    var shift_num = [new_origin_i[0]-local_map_origin_i_[0], new_origin_i[1]-local_map_origin_i_[1], new_origin_i[2]-local_map_origin_i_[2]];
    var clear_id = [[], [], []];
    var clearAll = false;
    for(let i = 0; i < 3; i++){
        if(shift_num[i] > map_size_i[i]){
            ROGdata = new Float32Array(dimX*dimY*dimZ*pointsPerGrid*3);
            colors = new Float32Array(dimX*dimY*dimZ*pointsPerGrid*3);
            local_map_origin_i_ = [new_origin_i[0], new_origin_i[1], new_origin_i[2]];
            geometry.getAttribute('position').needsUpdate = true;
            geometry.getAttribute('color').needsUpdate = true;
            clearAll = true;
            break;
        }
    }
    for(let i = 0; i < 3; i++){
        if(clearAll == true){
            break;
        }
        if(shift_num[i] == 0){
            continue;
        }

        var min_id_g = -half_map_size_i[i] + local_map_origin_i_[i];
        var min_id_l = min_id_g % map_size_i[i];

        if(shift_num[i]>0){
            // 循环生成需要清理的index
            for (let k = 0; k < shift_num[i]; k++) {
                let temp_id = min_id_l + k;
                temp_id = normalizeSliding(temp_id, -half_map_size_i[i], half_map_size_i[i]);
                clear_id[i].push(temp_id+half_map_size_i[i]);
            }
        }
        else{
            // 循环生成需要清理的index
            for (let k = -1; k >= shift_num[i]; k--) {
                let temp_id = min_id_l + k;
                temp_id = normalizeSliding(temp_id, -half_map_size_i[i], half_map_size_i[i]);
                clear_id[i].push(temp_id+half_map_size_i[i]);
            }
        }
    }

    if(clear_id[0].length > 0){
        for(let i = 0; i < clear_id[0].length; i++){
            for(let j = 0; j < dimY; j++){
                for(let k = 0; k < dimZ; k++){
                    var offset = clear_id[0][i] * dimY * dimZ + j * dimZ + k;
                    ROGMapGridOffest[offset] = 0;
                    for(let a = 0; a < pointsPerGrid * 3; a++){
                        geometry.getAttribute('position').array[offset*pointsPerGrid * 3+a] = 1000;
                        geometry.getAttribute('color').array[offset*pointsPerGrid * 3+a] = 0;
                    }
                }
            }
        }
        geometry.getAttribute('position').needsUpdate = true;
        geometry.getAttribute('color').needsUpdate = true;
        local_map_origin_i_ = [new_origin_i[0], new_origin_i[1], new_origin_i[2]];
    }

    if(clear_id[1].length > 0){
        for(let i = 0; i < dimX; i++){
            for(let j = 0; j < clear_id[1].length; j++){
                for(let k = 0; k < dimZ; k++){
                    var offset = i * dimY * dimZ + clear_id[1][j] * dimZ + k;
                    ROGMapGridOffest[offset] = 0;
                    for(let a = 0; a < pointsPerGrid * 3; a++){
                        geometry.getAttribute('position').array[offset*pointsPerGrid * 3+a] = 1000;
                        geometry.getAttribute('color').array[offset*pointsPerGrid * 3+a] = 0;
                    }
                }
            }
        }
        geometry.getAttribute('position').needsUpdate = true;
        geometry.getAttribute('color').needsUpdate = true;
        local_map_origin_i_ = [new_origin_i[0], new_origin_i[1], new_origin_i[2]];
    }

    if(clear_id[2].length > 0){
        for(let i = 0; i < dimX; i++){
            for(let j = 0; j < dimY; j++){
                for(let k = 0; k < clear_id[2].length; k++){
                    var offset = i * dimY * dimZ + j * dimZ +  clear_id[2][k];
                    ROGMapGridOffest[offset] = 0;
                    for(let a = 0; a < pointsPerGrid * 3; a++){
                        geometry.getAttribute('position').array[offset*pointsPerGrid * 3+a] = 1000;
                        geometry.getAttribute('color').array[offset*pointsPerGrid * 3+a] = 0;
                    }
                }
            }
        }
        geometry.getAttribute('position').needsUpdate = true;
        geometry.getAttribute('color').needsUpdate = true;
        local_map_origin_i_ = [new_origin_i[0], new_origin_i[1], new_origin_i[2]];
    }

    //增加
    for (let i = 0; i < parseInt(partOfPC.length); i += 3){

        var x = parseFloat(partOfPC[i]);
        var y = parseFloat(partOfPC[i+1]);
        var z = parseFloat(partOfPC[i+2]);

        if(x <= xLeftBoundry || x >= xRightBoundry || y <= yLeftBoundry || y >= yRightBoundry || z <= zLeftBoundry || z >= zRightBoundry){
            continue;
        }

        var mapSize = [dimX, dimY, dimZ];
        var point = [x,y,z];
        var globalX = Math.floor(point[0] / resolution);
        var globalY = Math.floor(point[1] / resolution);
        var globalZ = Math.floor(point[2] / resolution);
        var tx = globalX % mapSize[0];
        var ty = globalY % mapSize[1];
        var tz = globalZ % mapSize[2];
        var localX = normalize(tx, mapSize[0]);
        var localY = normalize(ty, mapSize[1]);
        var localZ = normalize(tz, mapSize[2]);
        var address = localX * mapSize[1] * mapSize[2] + localY * mapSize[2] + localZ;
        var offset = address * pointsPerGrid * 3;

        if (ROGMapGridOffest[address] < pointsPerGrid * 3){
            geometry.getAttribute('position').array[offset + ROGMapGridOffest[address]] = point[0];
            geometry.getAttribute('position').array[offset + ROGMapGridOffest[address]+1] = point[1];
            geometry.getAttribute('position').array[offset + ROGMapGridOffest[address]+2] = point[2];

            let color = getColorByNumber(point[2], topNum, orangeMax, yellowMax, greenMax);
            
            geometry.getAttribute('color').array[offset + ROGMapGridOffest[address]] = color.r/255;
            geometry.getAttribute('color').array[offset + ROGMapGridOffest[address]+1] = color.g/255;
            geometry.getAttribute('color').array[offset + ROGMapGridOffest[address]+2] = color.b/255;

            ROGMapGridOffest[address] = ROGMapGridOffest[address] + 3;
            geometry.getAttribute('position').needsUpdate = true;
            geometry.getAttribute('color').needsUpdate = true;
        }
    }
}

// Touch
let distanceTouch = distance;
let thetaTouch = theta;
let phiTouch = phi;

// 触摸交互
let isDragging = false;
let previousTouchPosition = {
    x: 0,
    y: 0
};

var midX_old
var midY_old

var old_touchX, old_touchY;
var old_touchX1, old_touchY1;
var old_touchX2, old_touchY2;
var drag = false;
var rotateThreshold = 1;
var hor_flag = true;
var ver_flag = true;

var old_touchX_3_1;
var old_touchY_3_1;
var old_touchX_3_2;
var old_touchY_3_2;
var old_touchX_3_3;
var old_touchY_3_3;

var zoomScale_count = 0;

renderContainer.addEventListener('touchstart', (event) => {
    // if (!window.isRenderMain) {
    //     event.preventDefault();
    //     return;  // 🚫 小屏禁交互
    // }
    event.preventDefault();
    distanceTouch = distance;
    thetaTouch = theta;
    phiTouch = phi;
    if (event.touches.length == 1) {
        isDragging = true;
        previousTouchPosition = {
            x: event.touches[0].clientX,
            y: event.touches[0].clientY
        };
    }
    else if(event.touches.length == 2){
        drag = true;
        old_touchX1 = event.touches[0].clientX;
        old_touchY1 = event.touches[0].clientY;
        old_touchX2 = event.touches[1].clientX;
        old_touchY2 = event.touches[1].clientY;
        midX_old = (old_touchX1 + old_touchX2) / 2;
        midY_old = (old_touchY1 + old_touchY2) / 2;

        event.preventDefault();
    }
    // else if(event.touches.length == 3){
    //     drag = true;
    //     old_touchX_3_1 = event.touches[0].clientX;
    //     old_touchY_3_1 = event.touches[0].clientY;
    //     old_touchX_3_2 = event.touches[1].clientX;
    //     old_touchY_3_2 = event.touches[1].clientY;
    //     old_touchX_3_3 = event.touches[2].clientX;
    //     old_touchY_3_3 = event.touches[2].clientY;
    //     event.preventDefault();
    // }
}, { passive: false });

renderContainer.addEventListener('touchmove', (event) => {
    // if (!window.isRenderMain) {
    //     event.preventDefault();
    //     return;  // 🚫 小屏禁交互
    // }
    event.preventDefault();
    if (isDragging) {
        if (event.touches.length == 1){
            material2.opacity = 0.1;

            const deltaMove = {
                x: event.touches[0].clientX - previousTouchPosition.x,
                y: event.touches[0].clientY - previousTouchPosition.y
            };

            const rotationSpeed = 0.006;

            // 更新极坐标角度
            thetaTouch -= deltaMove.y * rotationSpeed;
            phiTouch += deltaMove.x * rotationSpeed;

            // 限制 phi 的范围
            // phi = Math.max(0.01, Math.min(Math.PI - 0.01, phi));

            // 根据极坐标计算新的相机位置
            camera.position.x = sphere.position.x + distanceTouch * Math.sin(phiTouch) * Math.sin(thetaTouch);
            camera.position.y = sphere.position.y + distanceTouch * Math.cos(phiTouch);
            camera.position.z = sphere.position.z + distanceTouch * Math.sin(phiTouch) * Math.cos(thetaTouch);

            const targetVector = new THREE.Vector3().subVectors(sphere.position, camera.position).normalize();
            camera.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), targetVector);
            const rotationAxis = new THREE.Vector3(0, 0, -1);
            const rotationAngle = Math.PI / 2 - current_radian_z; // 90 度
            const additionalRotation = new THREE.Quaternion().setFromAxisAngle(rotationAxis, rotationAngle);
            camera.quaternion.multiply(additionalRotation);
            previousTouchPosition = {
                x: event.touches[0].clientX,
                y: event.touches[0].clientY
            };
        }

        // if (event.touches.length === 1) {
        //     const touch = event.touches[0];
        //     const deltaMove = {
        //         x: touch.clientX - previousTouchPosition.x,
        //         y: touch.clientY - previousTouchPosition.y
        //     };

        //     const camToTarget = new THREE.Vector3().subVectors(camera.position, sphere.position);

        //     const rotationSpeed = 0.005;

        //     // 判断滑动主方向
        //     if (Math.abs(deltaMove.x) > Math.abs(deltaMove.y)) {
        //         // 👉 左右滑动：绕 Y 轴
        //         const angleY = deltaMove.x * rotationSpeed;
        //         camToTarget.applyAxisAngle(new THREE.Vector3(0, 1, 0), angleY);
        //     } else {
        //         // 👆 上下滑动：绕相机右手方向（X 轴）
        //         const cameraRight = new THREE.Vector3().crossVectors(camera.up, camToTarget).normalize();
        //         const angleX = deltaMove.y * rotationSpeed;
        //         camToTarget.applyAxisAngle(cameraRight, angleX);
        //     }

        //     // 更新相机位置
        //     camera.position.copy(sphere.position).add(camToTarget);
        //     camera.lookAt(sphere.position);

        //     previousTouchPosition = {
        //         x: touch.clientX,
        //         y: touch.clientY
        //     };
        // }



        else if (event.touches.length == 2) {
            const current_touchX1 = event.touches[0].clientX;
            const current_touchY1 = event.touches[0].clientY;
            const current_touchX2 = event.touches[1].clientX;
            const current_touchY2 = event.touches[1].clientY;

            const newX = Math.abs(current_touchX2 - current_touchX1);
            const newY = Math.abs(current_touchY2 - current_touchY1);
            const newLen = Math.sqrt(newX * newX + newY * newY);

            const oldX = Math.abs(old_touchX2 - old_touchX1);
            const oldY = Math.abs(old_touchY2 - old_touchY1);
            const oldLen = Math.sqrt(oldX * oldX + oldY * oldY);

            const zoomDelta = newLen - oldLen;
            const zoomThreshold = 2;       // 可以调大一点，更防抖
            const dragThreshold = 4;      // 判断是否真的在拖动

            const Xaverage = (current_touchX1 + current_touchX2) / 2;
            const Yaverage = (current_touchY1 + current_touchY2) / 2;
            const oldXaverage = (old_touchX1 + old_touchX2) / 2;
            const oldYaverage = (old_touchY1 + old_touchY2) / 2;

            const deltaX = Xaverage - oldXaverage;
            const deltaY = Yaverage - oldYaverage;

            if (Math.abs(zoomDelta) > zoomThreshold) {
                // 👇 识别为缩放
                const direction = new THREE.Vector3();
                direction.subVectors(sphere.position, camera.position).normalize();

                if (zoomDelta < 0) {
                    const direction = new THREE.Vector3();
                    direction.subVectors(sphere.position, camera.position).normalize();
                    camera.position.addScaledVector(direction, zoomDelta * 0.012);
                } else {
                    let camera_odom_distance = Math.sqrt((camera.position.x - sphere.position.x)*(camera.position.x - sphere.position.x) + (camera.position.y - sphere.position.y)*(camera.position.y - sphere.position.y) + (camera.position.z - sphere.position.z)*(camera.position.z - sphere.position.z));
                    if( camera_odom_distance > zoomLimit){
                        const direction = new THREE.Vector3();
                        direction.subVectors(sphere.position, camera.position).normalize();
                        camera.position.addScaledVector(direction, zoomDelta * 0.012);
                        //  zoomScale_count = zoomScale_count + 1;
                    }
                }

            } else if (Math.abs(deltaX) > dragThreshold || Math.abs(deltaY) > dragThreshold) {
                // 👇 识别为拖动
                cameraFix = true;

                sphere.scale.set(0, 0, 0);  // 禁止缩放中显示球体

                // camera → sphere 向量，定义前方向
                const forward = new THREE.Vector3().subVectors(sphere.position, camera.position).normalize();

                // 构造 Right（右方向）= forward × worldUp
                const worldUp = new THREE.Vector3(0, 1, 0);
                const right = new THREE.Vector3().crossVectors(forward, worldUp).normalize();

                // 构造真正的 Up（屏幕竖直）= right × forward
                const up = new THREE.Vector3().crossVectors(right, forward).normalize();

                // 滑动方向（deltaY：上下，deltaX：左右）
                const moveX = deltaY * 0.015;  // 手指向右划，相机向左移，乘负号
                const moveY = deltaX * 0.015;

                // 合成滑动位移向量（Right + Up 线性组合）
                const displacement = new THREE.Vector3()
                    .addScaledVector(right, moveX)
                    .addScaledVector(up, moveY);

                // 同时移动 camera 和 sphere
                camera.position.add(displacement);
                sphere.position.add(displacement);

                // 更新角度信息
                distance = camera.position.distanceTo(sphere.position);
                theta = Math.atan2(camera.position.x - sphere.position.x, camera.position.z - sphere.position.z);
                phi = Math.acos((camera.position.y - sphere.position.y) / distance);
            }

            // 更新 old 的位置用于下一帧
            old_touchX1 = current_touchX1;
            old_touchY1 = current_touchY1;
            old_touchX2 = current_touchX2;
            old_touchY2 = current_touchY2;
        }

        // else if(event.touches.length == 3){

        //     cameraFix = true;

        //     sphere.scale.x = 0;
        //     sphere.scale.y = 0;
        //     sphere.scale.z = 0;

        //     let current_touchX1 = event.touches[0].clientX;
        //     let current_touchY1 = event.touches[0].clientY;
        //     let current_touchX2 = event.touches[1].clientX;
        //     let current_touchY2 = event.touches[1].clientY;
        //     let current_touchX3 = event.touches[2].clientX;
        //     let current_touchY3 = event.touches[2].clientY;

        //     let Xaverage =(current_touchX1 + current_touchX2 + current_touchX3)/3;
        //     let Yaverage =(current_touchY1 + current_touchY2 + current_touchY3)/3;

        //     let oldXaverage = (old_touchX_3_1 + old_touchX_3_2 + old_touchX_3_3)/3;
        //     let oldYaverage = (old_touchY_3_1 + old_touchY_3_2 + old_touchY_3_3)/3;

        //     // 向右
        //     if (Xaverage - oldXaverage > 0){
        //         let cameraPos = [camera.position.x, camera.position.y, camera.position.z];
        //         let spherePos = [sphere.position.x, sphere.position.y, sphere.position.z];
        //         let referencePoint = rotatePointAroundZAxisAroundPointB(cameraPos, spherePos, Math.PI/2, cameraDistanceY);
        //         const referencePointVector = new THREE.Vector3(referencePoint[0], referencePoint[1], referencePoint[2]);
        //         const direction = new THREE.Vector3().subVectors(referencePointVector, sphere.position).normalize();
        //         // 定义移动距离
        //         const moveDistance = -0.05;

        //         // 计算位移向量
        //         const displacement = direction.clone().multiplyScalar(moveDistance);

        //         // 移动相机
        //         camera.position.add(displacement); 
        //         sphere.position.add(displacement); 

        //     }
        //     else{
        //         let cameraPos = [camera.position.x, camera.position.y, camera.position.z];
        //         let spherePos = [sphere.position.x, sphere.position.y, sphere.position.z];
        //         let referencePoint = rotatePointAroundZAxisAroundPointB(cameraPos, spherePos, Math.PI/2, cameraDistanceY);
        //         const referencePointVector = new THREE.Vector3(referencePoint[0], referencePoint[1], referencePoint[2]);
        //         const direction = new THREE.Vector3().subVectors(referencePointVector, sphere.position).normalize();
        //         // 定义移动距离
        //         const moveDistance = 0.05;

        //         // 计算位移向量
        //         const displacement = direction.clone().multiplyScalar(moveDistance);

        //         // 移动相机
        //         camera.position.add(displacement); 
        //         sphere.position.add(displacement);
        //     }
        //     distance = camera.position.distanceTo(sphere.position);
        //     theta = Math.atan2(camera.position.x - sphere.position.x, camera.position.z - sphere.position.z);
        //     phi = Math.acos((camera.position.y - sphere.position.y) / distance);
        // }

        else if(event.touches.length == 4){

            material2.opacity = 0;
            cameraFix = false;

            sphere.scale.x = 0;
            sphere.scale.y = 0;
            sphere.scale.z = 0;

            camera.rotation.x = camera_xR_save;
            camera.rotation.y = camera_yR_save;
            camera.rotation.z = camera_zR_save;
            camera.position.x = camera_x_record;
            camera.position.y = camera_y_record;
            camera.position.z = camera_z_record;

            sphere.position.x = sphere2.position.x;
            sphere.position.y = sphere2.position.y;
            sphere.position.z = sphere2.position.z;

            distance = camera.position.distanceTo(sphere.position);
            theta = Math.atan2(camera.position.x - sphere.position.x, camera.position.z - sphere.position.z);
            phi = Math.acos((camera.position.y - sphere.position.y) / distance);
        }
    }
}, { passive: false });

renderContainer.addEventListener('touchend', () => {
    // if (!window.isRenderMain) {
    //     event.preventDefault();
    //     return;  // 🚫 小屏禁交互
    // }
    event.preventDefault();
    distance = camera.position.distanceTo(sphere.position);
    theta = Math.atan2(camera.position.x - sphere.position.x, camera.position.z - sphere.position.z);
    phi = Math.acos((camera.position.y - sphere.position.y) / distance);
    isDragging = false;
}, { passive: false });
drag = false;
var old_x, old_y;
var zRangeStart = 0;
var zRangeEnd = 100;

var mouseDown = function(e) {
    drag = true;
    old_x = e.pageX, old_y = e.pageY;
    e.preventDefault();
    return false;
};
var mouseUp = function(e){
    drag = false;
};
var mouseMove = function(e) {
    if (!drag) return false;
    var new_x = e.pageX;
    var new_y = e.pageY;
    if(new_x > old_x){
        const angleInRadians = THREE.MathUtils.degToRad(-1);
        const rotationQuaternion = new THREE.Quaternion();
        rotationQuaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), angleInRadians);
        camera.quaternion.multiply(rotationQuaternion);
    }
    else if(new_x < old_x){
        const angleInRadians = THREE.MathUtils.degToRad(1);
        const rotationQuaternion = new THREE.Quaternion();
        rotationQuaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), angleInRadians);
        camera.quaternion.multiply(rotationQuaternion);
    }

    else if (new_y > old_y){
        const angleInRadians = THREE.MathUtils.degToRad(-1);
        const rotationQuaternion = new THREE.Quaternion();
        rotationQuaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), angleInRadians);
        camera.quaternion.multiply(rotationQuaternion);
    }

    else if (new_y < old_y){
        const angleInRadians = THREE.MathUtils.degToRad(1);
        const rotationQuaternion = new THREE.Quaternion();
        rotationQuaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), angleInRadians);
        camera.quaternion.multiply(rotationQuaternion);
    }

    old_x = e.pageX, old_y = e.pageY;
    e.preventDefault();
};
renderContainer.addEventListener("mousedown", mouseDown, false);
renderContainer.addEventListener("mouseup", mouseUp, false);
// renderContainer.addEventListener("mouseout", mouseUp, false);
renderContainer.addEventListener("mousemove", mouseMove, false);

// renderContainer.addEventListener("mousedown", (e) => {
//     if (!window.isRenderMain) return;
//     mouseDown(e);
// }, false);

// renderContainer.addEventListener("mouseup", (e) => {
//     if (!window.isRenderMain) return;
//     mouseUp(e);
// }, false);

// renderContainer.addEventListener("mousemove", (e) => {
//     if (!window.isRenderMain) return;
//     mouseMove(e);
// }, false);

    
// function resizeRendererToDisplaySize() {
//     const canvas = renderer.domElement;
//     const width = canvas.clientWidth;
//     const height = canvas.clientHeight;

//     const needResize = canvas.width !== width || canvas.height !== height;

//     if (needResize) {
//     renderer.setSize(width, height, false);
//     camera.aspect = width / height;
//     camera.updateProjectionMatrix();
//     console.log("📐 Renderer 尺寸同步到 CSS 大小");
//     }
// }

    // function animate( time ) {
    //     resizeRendererToDisplaySize();
    //     renderer.render( scene, camera );
    // }
    
//     function onWindowResize() {
//     const canvas = document.getElementById('my_Canvas');
//     const width = canvas.clientWidth;
//     const height = canvas.clientHeight;

//     camera.aspect = width / height;
//     camera.updateProjectionMatrix();
//     renderer.setSize(width, height);
// }

// // 把函数挂载到全局，方便 HTML 页面调用
// window.onWindowResize = onWindowResize;

